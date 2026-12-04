import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const MONTHLY_QUOTA_LIMIT = 150;
const GEMINI_MODEL = 'gemini-2.5-flash';

interface GenerateReplyRequest {
  business_id: string;
  reviewer_name?: string;
  rating: number;
  original_review: string;
  tone: 'cordial' | 'crise' | 'vendedor';
}

const TONE_INSTRUCTIONS: Record<GenerateReplyRequest['tone'], string> = {
  cordial:
    'Tom cordial, caloroso, humano e acolhedor. Agradeça genuinamente pelo feedback, valide o que o cliente destacou e reforce que será sempre bem-vindo.',
  crise:
    'Tom empático, profissional, calmo e resolutivo (contorno de crise). Peça desculpas sinceras sem discutir nem transferir culpa, mostre compromisso real com a melhoria e convide o cliente para resolver no privado via WhatsApp/telefone.',
  vendedor:
    'Tom amigável e vendedor sutil. Agradeça pelo carinho e, de forma natural e elegante (sem parecer propaganda forçada), mencione outro serviço relacionado das palavras-chave da empresa para a próxima visita.',
};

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
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!geminiApiKey) {
      return jsonResponse({ error: 'GEMINI_API_KEY não configurada nos Secrets do Supabase.' }, 500);
    }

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

    const payload = (await req.json()) as GenerateReplyRequest;
    const { business_id, reviewer_name, rating, original_review, tone } = payload;

    if (!business_id || !original_review?.trim() || !rating || rating < 1 || rating > 5) {
      return jsonResponse({ error: 'Dados obrigatórios inválidos para geração.' }, 400);
    }

    if (!['cordial', 'crise', 'vendedor'].includes(tone)) {
      return jsonResponse({ error: 'Tom de voz inválido.' }, 400);
    }

    // 1. Buscar empresa (RLS garante que pertence ao usuário autenticado)
    const { data: business, error: bizError } = await supabase
      .from('businesses')
      .select('id, name, niche, city_neighborhood, keywords, contact_whatsapp')
      .eq('id', business_id)
      .single();

    if (bizError || !business) {
      return jsonResponse({ error: 'Empresa não encontrada ou acesso negado.' }, 404);
    }

    // 2. Verificar cota mensal suave de 150 gerações (RNF04)
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

    const { count: monthlyCount, error: countError } = await supabase
      .from('ai_responses')
      .select('id', { count: 'exact', head: true })
      .eq('business_id', business.id)
      .gte('created_at', monthStart);

    if (countError) {
      return jsonResponse({ error: 'Falha ao consultar cota mensal.' }, 500);
    }

    const usedThisMonth = monthlyCount ?? 0;
    if (usedThisMonth >= MONTHLY_QUOTA_LIMIT) {
      return jsonResponse(
        {
          error: `Limite mensal de ${MONTHLY_QUOTA_LIMIT} gerações atingido. Sua cota renova no dia 1º do próximo mês.`,
          monthly_used: usedThisMonth,
          monthly_limit: MONTHLY_QUOTA_LIMIT,
        },
        429
      );
    }

    // 3. Montar prompt otimizado para SEO Local
    const keywordsList = (business.keywords ?? []).filter(Boolean).join(', ');
    const prompt = `Você é um especialista brasileiro em Reputação Online e SEO Local para Google Maps (Google Business Profile).

Escreva UMA única resposta pronta para ser publicada diretamente no Google em nome da empresa abaixo.

DADOS DA EMPRESA:
- Nome: ${business.name}
- Nicho/Segmento: ${business.niche}
- Cidade e Bairro: ${business.city_neighborhood}
- Palavras-chave estratégicas (SEO Local): ${keywordsList || business.niche}
- WhatsApp de atendimento (use apenas se for tom de crise e estiver preenchido): ${business.contact_whatsapp || 'não informado'}

AVALIAÇÃO DO CLIENTE:
- Nome do cliente: ${reviewer_name?.trim() || 'Não informado'}
- Nota: ${rating} de 5 estrelas
- Texto da avaliação: "${original_review.trim()}"

TOM DE VOZ OBRIGATÓRIO:
${TONE_INSTRUCTIONS[tone]}

REGRAS DE SEO LOCAL E QUALIDADE:
1. Escreva em português do Brasil natural, caloroso e autêntico (nunca soe robótico ou genérico como "Agradecemos o contato").
2. Insira de forma orgânica o nome da empresa, a localização (${business.city_neighborhood}) e 1 ou 2 palavras-chave estratégicas (sem parecer spam/keyword stuffing).
3. Se o cliente informou o nome, cumprimente-o pelo primeiro nome.
4. Tamanho ideal: entre 2 e 4 frases curtas (máximo ~420 caracteres).
5. Use no máximo 1 emoji sutil (ou nenhum, no caso de tom de crise).
6. Retorne APENAS o texto final da resposta, sem aspas, sem títulos e sem explicações extras.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.72,
            maxOutputTokens: 320,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errBody = await geminiRes.text();
      console.error('Gemini API error:', errBody);
      return jsonResponse({ error: 'Erro ao gerar resposta com a IA Gemini.' }, 502);
    }

    const geminiData = await geminiRes.json();
    const generatedReply: string =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';

    if (!generatedReply) {
      return jsonResponse({ error: 'A IA retornou uma resposta vazia. Tente novamente.' }, 502);
    }

    // 4. Salvar no histórico (ai_responses)
    const { data: savedRecord, error: insertError } = await supabase
      .from('ai_responses')
      .insert({
        business_id: business.id,
        reviewer_name: reviewer_name?.trim() || null,
        rating,
        original_review: original_review.trim(),
        generated_reply: generatedReply,
        tone,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Insert ai_responses error:', insertError);
      return jsonResponse({ error: 'Resposta gerada, mas falhou ao salvar no histórico.' }, 500);
    }

    return jsonResponse({
      reply: generatedReply,
      record: savedRecord,
      monthly_used: usedThisMonth + 1,
      monthly_limit: MONTHLY_QUOTA_LIMIT,
    });
  } catch (err) {
    console.error('Unhandled error in generate-review-reply:', err);
    return jsonResponse({ error: 'Erro interno na função de geração.' }, 500);
  }
});
