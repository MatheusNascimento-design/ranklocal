import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const GEMINI_MODEL = 'gemini-2.5-flash';

interface RadarSearchPayload {
  action?: 'search' | 'generate_pitch';
  niche?: string;
  city_neighborhood?: string;
  radius_km?: number;
  min_rating?: number;
  max_rating?: number;
  min_reviews?: number;
  only_unanswered?: boolean;
  only_with_phone?: boolean;
  lead_id?: string;
}

interface PlaceReview {
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string };
  ownerResponse?: { text?: string };
}

interface GooglePlaceItem {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  reviews?: PlaceReview[];
}

function calculateOpportunityScore(params: {
  unansweredSampleCount: number;
  rating: number;
  totalReviews: number;
  phone: string | null;
}): number {
  let score = 0;
  if (params.unansweredSampleCount > 0) score += 40;
  if (params.rating >= 4.0 && params.rating <= 4.6) score += 30;
  if (params.totalReviews > 30) score += 20;
  if (params.phone) score += 10;
  return Math.min(100, score);
}

async function generateTrojanHorsePitch(
  geminiApiKey: string,
  lead: {
    business_name: string;
    niche?: string | null;
    address?: string | null;
    sample_reviewer_name?: string | null;
    sample_unanswered_review?: string | null;
  }
): Promise<string> {
  const reviewText =
    lead.sample_unanswered_review ||
    'Excelente atendimento, equipe muito atenciosa e ambiente organizado!';
  const reviewer = lead.sample_reviewer_name || 'um cliente recente';

  const prompt = `Você é Matheus, consultor de SEO Local e fundador do RankLocal.
Crie uma mensagem curta de prospecção no WhatsApp ("Cavalo de Troia") para o dono da empresa abaixo.

EMPRESA PROSPECTADA:
- Nome: ${lead.business_name}
- Nicho: ${lead.niche || 'Negócio Local'}
- Endereço: ${lead.address || 'região local'}
- Avaliação real sem resposta no Google: "${reviewText}" (por ${reviewer})

ESTRUTURA OBRIGATÓRIA DA MENSAGEM:
1. Saudação cordial e direta citando o nome da empresa e dizendo que encontrou o perfil deles no Google Maps.
2. Comente rapidamente que responder avaliações com palavras-chave locais ajuda a subir no ranking do Google Maps e que você já deixou pronta (sem custo) uma sugestão de resposta otimizada para a avaliação de ${reviewer}.
3. Inclua o bloco da resposta pronta entre aspas, otimizada para SEO Local (com nome da empresa, nicho e bairro/cidade).
4. Feche com um CTA leve perguntando se pode enviar uma demonstração de 1 minuto de como automatizar isso e blindar a nota com QR Code no balcão.

REGRAS:
- Português do Brasil natural, direto e respeitoso (sem parecer spam agressivo).
- Formatação limpa para WhatsApp (pode usar *negrito* moderadamente).
- Retorne APENAS o texto da mensagem pronta para colar no WhatsApp.`;

  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7, maxOutputTokens: 480 },
  });

  const endpoints = geminiApiKey.startsWith('AQ.')
    ? [
        `https://aiplatform.googleapis.com/v1/publishers/google/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      ]
    : [
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
        `https://aiplatform.googleapis.com/v1/publishers/google/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      ];

  for (const url of endpoints) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
      },
      body,
    });
    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return text;
    }
  }

  throw new Error('Falha ao gerar abordagem via Gemini.');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Token de autenticação ausente.' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const googlePlacesKey = Deno.env.get('GOOGLE_PLACES_API_KEY')?.trim();
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim();

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Sessão inválida ou expirada.' }, 401);
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();

    if (profileError || !profile?.is_admin) {
      return jsonResponse({ error: 'Acesso restrito a administradores do RankLocal.' }, 403);
    }

    const body = (await req.json()) as RadarSearchPayload;
    const action = body.action ?? 'search';

    if (action === 'generate_pitch') {
      if (!geminiApiKey) {
        return jsonResponse({ error: 'GEMINI_API_KEY não configurada nos Secrets.' }, 500);
      }
      if (!body.lead_id) {
        return jsonResponse({ error: 'lead_id é obrigatório.' }, 400);
      }

      const { data: lead, error: leadErr } = await supabase
        .from('prospected_leads')
        .select('*')
        .eq('id', body.lead_id)
        .single();

      if (leadErr || !lead) {
        return jsonResponse({ error: 'Lead não encontrado.' }, 404);
      }

      const pitch = await generateTrojanHorsePitch(geminiApiKey, lead);

      const { data: updated, error: updErr } = await supabase
        .from('prospected_leads')
        .update({ generated_pitch: pitch })
        .eq('id', lead.id)
        .select()
        .single();

      if (updErr) {
        return jsonResponse({ error: 'Falha ao salvar abordagem gerada.' }, 500);
      }

      return jsonResponse({ lead: updated });
    }

    if (!googlePlacesKey) {
      return jsonResponse(
        { error: 'GOOGLE_PLACES_API_KEY não configurada nos Secrets do Supabase.' },
        500
      );
    }

    const niche = body.niche?.trim();
    const location = body.city_neighborhood?.trim();
    if (!niche || !location) {
      return jsonResponse({ error: 'Informe o nicho e a cidade/bairro para varredura.' }, 400);
    }

    const minRating = body.min_rating ?? 3.8;
    const maxRating = body.max_rating ?? 4.7;
    const minReviews = body.min_reviews ?? 15;
    const onlyUnanswered = body.only_unanswered ?? true;
    const onlyWithPhone = body.only_with_phone ?? true;

    const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': googlePlacesKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.rating,places.userRatingCount,places.reviews',
      },
      body: JSON.stringify({
        textQuery: `${niche} em ${location}`,
        languageCode: 'pt-BR',
        regionCode: 'BR',
        pageSize: 20,
      }),
    });

    if (!searchRes.ok) {
      const errText = await searchRes.text();
      console.error('Google Places API error:', errText);
      return jsonResponse({ error: 'Falha ao consultar Google Places API (New).' }, 502);
    }

    const searchData = await searchRes.json();
    const places: GooglePlaceItem[] = searchData.places ?? [];

    const leadsToUpsert = [];

    for (const place of places) {
      const rating = Number(place.rating ?? 0);
      const totalReviews = Number(place.userRatingCount ?? 0);
      const phone = place.nationalPhoneNumber || place.internationalPhoneNumber || null;

      if (rating < minRating || rating > maxRating) continue;
      if (totalReviews < minReviews) continue;
      if (onlyWithPhone && !phone) continue;

      const reviews = (place.reviews ?? []).slice(0, 5);
      const unansweredReviews = reviews.filter((r) => !r.ownerResponse?.text);
      const unansweredSampleCount = unansweredReviews.length;

      if (onlyUnanswered && unansweredSampleCount === 0) continue;

      const sampleReviewObj =
        unansweredReviews.find((r) => (r.text?.text || r.originalText?.text)?.trim()) ||
        reviews[0];
      const sampleText =
        sampleReviewObj?.text?.text || sampleReviewObj?.originalText?.text || null;
      const sampleReviewer = sampleReviewObj?.authorAttribution?.displayName || null;

      const score = calculateOpportunityScore({
        unansweredSampleCount:
          unansweredSampleCount === reviews.length && reviews.length > 0
            ? unansweredSampleCount
            : 0,
        rating,
        totalReviews,
        phone,
      });

      let pitch: string | null = null;
      if (geminiApiKey && sampleText && leadsToUpsert.length < 5) {
        try {
          pitch = await generateTrojanHorsePitch(geminiApiKey, {
            business_name: place.displayName?.text ?? 'Empresa Local',
            niche,
            address: place.formattedAddress,
            sample_reviewer_name: sampleReviewer,
            sample_unanswered_review: sampleText,
          });
        } catch (pitchErr) {
          console.warn('Pitch pre-generation skipped:', pitchErr);
        }
      }

      leadsToUpsert.push({
        google_place_id: place.id,
        business_name: place.displayName?.text ?? 'Negócio sem nome',
        niche,
        address: place.formattedAddress ?? location,
        phone,
        rating,
        total_reviews: totalReviews,
        unanswered_sample_count: unansweredSampleCount,
        opportunity_score: score,
        sample_unanswered_review: sampleText,
        sample_reviewer_name: sampleReviewer,
        generated_pitch: pitch,
      });
    }

    if (leadsToUpsert.length === 0) {
      return jsonResponse({ leads: [], total_scanned: places.length });
    }

    const { data: savedLeads, error: upsertError } = await supabase
      .from('prospected_leads')
      .upsert(leadsToUpsert, { onConflict: 'google_place_id', ignoreDuplicates: false })
      .select()
      .order('opportunity_score', { ascending: false });

    if (upsertError) {
      console.error('Upsert prospected_leads error:', upsertError);
      return jsonResponse({ error: 'Falha ao salvar leads encontrados.' }, 500);
    }

    return jsonResponse({
      leads: savedLeads,
      total_scanned: places.length,
    });
  } catch (err) {
    console.error('Unhandled error in radar-search:', err);
    return jsonResponse({ error: 'Erro interno na função de prospecção.' }, 500);
  }
});
