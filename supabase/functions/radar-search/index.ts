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

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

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

interface SerperPlaceItem {
  position?: number;
  title?: string;
  address?: string;
  phoneNumber?: string;
  phone?: string;
  rating?: number;
  ratingCount?: number;
  reviews?: number;
  cid?: string;
  fid?: string;
  placeId?: string;
  category?: string;
}

interface SerperReviewItem {
  rating?: number;
  snippet?: string;
  text?: string;
  user?: { name?: string };
  response?: unknown;
  ownerResponse?: unknown;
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

  const endpoints = [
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

async function fetchSerperReviews(
  serperApiKey: string,
  place: SerperPlaceItem
): Promise<SerperReviewItem[]> {
  const payload: Record<string, string> = { gl: 'br', hl: 'pt-br' };
  if (place.cid) payload.cid = String(place.cid);
  else if (place.fid) payload.fid = place.fid;
  else if (place.placeId) payload.placeId = place.placeId;
  else return [];

  try {
    const res = await fetch('https://google.serper.dev/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': serperApiKey,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.reviews) ? (data.reviews as SerperReviewItem[]) : [];
  } catch {
    return [];
  }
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
    const serperApiKey = Deno.env.get('SERPER_API_KEY')?.trim();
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

    const leadsToUpsert: Record<string, unknown>[] = [];
    let totalScanned = 0;

    // =========================================================================
    // PROVEDOR 1 (PREFERENCIAL GRATUITO): Serper.dev (2.500 buscas grátis)
    // =========================================================================
    if (serperApiKey) {
      const serperRes = await fetch('https://google.serper.dev/maps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': serperApiKey,
        },
        body: JSON.stringify({
          q: `${niche} em ${location}`,
          gl: 'br',
          hl: 'pt-br',
        }),
      });

      if (!serperRes.ok) {
        const errText = await serperRes.text();
        console.error('Serper API error:', errText);
        return jsonResponse(
          { error: `Falha na API Serper (${serperRes.status}): verifique sua SERPER_API_KEY.` },
          502
        );
      }

      const serperData = await serperRes.json();
      const places: SerperPlaceItem[] = serperData.places ?? [];
      totalScanned = places.length;

      let reviewsCheckedCount = 0;

      for (const place of places) {
        const rating = Number(place.rating ?? 0);
        const totalReviews = Number(place.ratingCount ?? place.reviews ?? 0);
        const phone = place.phoneNumber || place.phone || null;

        if (rating < minRating || rating > maxRating) continue;
        if (totalReviews < minReviews) continue;
        if (onlyWithPhone && !phone) continue;

        let unansweredSampleCount = 0;
        let sampleText: string | null = null;
        let sampleReviewer: string | null = null;

        // Consulta /reviews para os primeiros 5 locais filtrados (economiza créditos Serper)
        if (reviewsCheckedCount < 5) {
          reviewsCheckedCount += 1;
          const reviews = (await fetchSerperReviews(serperApiKey, place)).slice(0, 5);
          if (reviews.length > 0) {
            const unanswered = reviews.filter((r) => !r.response && !r.ownerResponse);
            unansweredSampleCount = unanswered.length;
            if (onlyUnanswered && unansweredSampleCount === 0) continue;

            const chosen =
              unanswered.find((r) => (r.snippet || r.text)?.trim()) || reviews[0];
            sampleText = chosen?.snippet || chosen?.text || null;
            sampleReviewer = chosen?.user?.name || null;
          } else {
            // Sem amostra de reviews retornada: mantém o lead para validação manual
            unansweredSampleCount = 1;
          }
        } else {
          unansweredSampleCount = 1;
        }

        const score = calculateOpportunityScore({
          unansweredSampleCount,
          rating,
          totalReviews,
          phone,
        });

        let pitch: string | null = null;
        if (geminiApiKey && leadsToUpsert.length < 5) {
          try {
            pitch = await generateTrojanHorsePitch(geminiApiKey, {
              business_name: place.title ?? 'Empresa Local',
              niche: place.category || niche,
              address: place.address ?? location,
              sample_reviewer_name: sampleReviewer,
              sample_unanswered_review: sampleText,
            });
          } catch (pitchErr) {
            console.warn('Pitch pre-generation skipped:', pitchErr);
          }
        }

        const uniquePlaceId =
          place.placeId ||
          (place.cid ? `serper_cid_${place.cid}` : null) ||
          place.fid ||
          `serper_${(place.title || 'lead').toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 40)}_${totalReviews}`;

        leadsToUpsert.push({
          google_place_id: uniquePlaceId,
          business_name: place.title ?? 'Negócio sem nome',
          niche: place.category || niche,
          address: place.address ?? location,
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
    }
    // =========================================================================
    // PROVEDOR 2 (ALTERNATIVO): Google Places API (New)
    // =========================================================================
    else if (googlePlacesKey) {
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
        let detail = '';
        try {
          detail = JSON.parse(errText)?.error?.message || '';
        } catch {
          detail = errText.slice(0, 140);
        }
        return jsonResponse(
          { error: `Falha na Google Places API (New): ${detail || searchRes.status}` },
          502
        );
      }

      const searchData = await searchRes.json();
      const places: GooglePlaceItem[] = searchData.places ?? [];
      totalScanned = places.length;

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
    } else {
      return jsonResponse(
        {
          error:
            'Configure SERPER_API_KEY (grátis em serper.dev) ou GOOGLE_PLACES_API_KEY nos Secrets do Supabase, ou use "+ Novo Lead Manual".',
        },
        500
      );
    }

    if (leadsToUpsert.length === 0) {
      return jsonResponse({ leads: [], total_scanned: totalScanned });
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
      total_scanned: totalScanned,
    });
  } catch (err) {
    console.error('Unhandled error in radar-search:', err);
    return jsonResponse({ error: 'Erro interno na função de prospecção.' }, 500);
  }
});
