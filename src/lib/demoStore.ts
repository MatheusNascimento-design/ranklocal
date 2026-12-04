import type {
  AiResponse,
  Business,
  LeadStatus,
  Profile,
  ProspectedLead,
  PublicBusiness,
  QrInteraction,
  RadarSearchFilters,
  ReplyTone,
} from '../types/database';
import { calculateOpportunityScore, isCurrentMonth, MONTHLY_AI_LIMIT } from './utils';

const STORAGE_KEY = 'ranklocal_demo_state_v1';

export interface DemoState {
  profile: Profile;
  business: Business | null;
  aiResponses: AiResponse[];
  qrInteractions: QrInteraction[];
  prospectedLeads: ProspectedLead[];
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600000).toISOString();
}

function daysFromNow(d: number): string {
  return new Date(Date.now() + d * 86400000).toISOString();
}

function buildInitialDemoState(): DemoState {
  const ownerId = 'demo-user-0001';
  const businessId = 'demo-biz-0001';

  const leadsRaw: Omit<ProspectedLead, 'opportunity_score'>[] = [
    {
      id: 'lead-1',
      google_place_id: 'ChIJ_demo_odonto_prime',
      business_name: 'Odonto Prime Campo Grande',
      niche: 'Clínica Odontológica',
      address: 'Av. Expedito Garcia, 1420 - Campo Grande, Cariacica - ES',
      phone: '(27) 99842-3109',
      rating: 4.3,
      total_reviews: 84,
      unanswered_sample_count: 5,
      sample_unanswered_review:
        'Fui fazer limpeza e clareamento, gostei muito da doutora, super cuidadosa. Só demorou um pouco na recepção.',
      sample_reviewer_name: 'Fernanda Oliveira',
      generated_pitch: null,
      status: 'new',
      notes: 'Clínica grande na Expedito Garcia — 5 últimas avaliações sem nenhuma resposta.',
      created_at: hoursAgo(6),
      updated_at: hoursAgo(6),
    },
    {
      id: 'lead-2',
      google_place_id: 'ChIJ_demo_oficina_turbo',
      business_name: 'Auto Center Cariacica Bosch',
      niche: 'Oficina Mecânica',
      address: 'Rod. BR-262, Km 4 - Jardim América, Cariacica - ES',
      phone: '(27) 99715-8821',
      rating: 4.4,
      total_reviews: 127,
      unanswered_sample_count: 5,
      sample_unanswered_review:
        'Trocaram a embreagem e fizeram revisão completa dos freios no mesmo dia. Preço justo e honesto!',
      sample_reviewer_name: 'Carlos Eduardo',
      generated_pitch: null,
      status: 'contacted',
      notes: 'Enviei mensagem no WhatsApp ontem à tarde; dono visualizou e pediu retorno quinta.',
      created_at: hoursAgo(26),
      updated_at: hoursAgo(12),
    },
    {
      id: 'lead-3',
      google_place_id: 'ChIJ_demo_barbearia_imperial',
      business_name: 'Barbearia Dom Bigode',
      niche: 'Barbearia',
      address: 'Rua Leopoldina, 210 - Itacibá, Cariacica - ES',
      phone: '(27) 99611-4450',
      rating: 4.5,
      total_reviews: 56,
      unanswered_sample_count: 5,
      sample_unanswered_review:
        'Melhor degradê da região, ambiente climatizado e cerveja gelada. Recomendo demais!',
      sample_reviewer_name: 'Lucas Ferreira',
      generated_pitch: null,
      status: 'trial',
      notes: 'Ativou teste de 14 dias. Já imprimiu a placa A5 do balcão.',
      created_at: hoursAgo(72),
      updated_at: hoursAgo(8),
    },
    {
      id: 'lead-4',
      google_place_id: 'ChIJ_demo_pet_amigos',
      business_name: 'Pet Shop & Clínica Patinhas',
      niche: 'Pet Shop',
      address: 'Av. Ministro Eurico Salles, 590 - Campo Grande, Cariacica - ES',
      phone: '(27) 99904-1290',
      rating: 4.2,
      total_reviews: 41,
      unanswered_sample_count: 5,
      sample_unanswered_review:
        'Meu cachorro volta sempre cheiroso do banho e tosa, equipe carinhosa com os animais.',
      sample_reviewer_name: 'Mariana Souza',
      generated_pitch: null,
      status: 'won',
      notes: 'Cliente ativo R$ 59,90/mês via PIX recorrente no Asaas!',
      created_at: hoursAgo(140),
      updated_at: hoursAgo(20),
    },
    {
      id: 'lead-5',
      google_place_id: 'ChIJ_demo_restaurante_sabor',
      business_name: 'Cantina Sabor da Terra',
      niche: 'Restaurante',
      address: 'Rua Santa Marta, 88 - Vera Cruz, Cariacica - ES',
      phone: '(27) 99532-7741',
      rating: 4.1,
      total_reviews: 28,
      unanswered_sample_count: 4,
      sample_unanswered_review:
        'Comida caseira deliciosa e bom preço no self-service, mas no sábado a fila fica bem grande.',
      sample_reviewer_name: 'Rafael Mendes',
      generated_pitch: null,
      status: 'new',
      notes: '',
      created_at: hoursAgo(3),
      updated_at: hoursAgo(3),
    },
  ];

  const prospectedLeads: ProspectedLead[] = leadsRaw.map((lead) => {
    const score = calculateOpportunityScore(lead);
    const fullLead: ProspectedLead = {
      ...lead,
      opportunity_score: score,
    };
    fullLead.generated_pitch = generateDemoTrojanPitch(fullLead);
    return fullLead;
  });

  return {
    profile: {
      id: ownerId,
      full_name: 'Matheus Nascimento',
      is_admin: true,
      created_at: hoursAgo(200),
    },
    business: {
      id: businessId,
      owner_id: ownerId,
      name: 'Clínica Sorriso Cariacica',
      slug: 'clinica-sorriso-cariacica',
      niche: 'Clínica Odontológica',
      city_neighborhood: 'Campo Grande, Cariacica - ES',
      keywords: [
        'implante dentário',
        'clareamento dental',
        'dentista',
        'ortodontia',
        'limpeza dental',
      ],
      google_review_url: 'https://g.page/r/clinica-sorriso-cariacica/review',
      contact_whatsapp: '(27) 99988-7766',
      subscription_status: 'trial',
      trial_ends_at: daysFromNow(11),
      created_at: hoursAgo(180),
    },
    aiResponses: [
      {
        id: 'ai-1',
        business_id: businessId,
        reviewer_name: 'Camila Rodrigues',
        rating: 5,
        original_review:
          'Fiz meu clareamento dental essa semana e amei o resultado! Atendimento super atencioso desde a recepção.',
        generated_reply:
          'Olá, Camila! Ficamos muito felizes em saber que você amou o resultado do seu clareamento dental aqui na Clínica Sorriso Cariacica. Cuidar do sorriso dos nossos pacientes em Campo Grande, Cariacica - ES com carinho e atenção é nossa prioridade. Conte sempre com a nossa equipe de dentistas!',
        tone: 'cordial',
        created_at: hoursAgo(5),
      },
      {
        id: 'ai-2',
        business_id: businessId,
        reviewer_name: 'Marcos Vinícius',
        rating: 2,
        original_review:
          'A consulta foi boa, mas esperei 40 minutos além do horário agendado.',
        generated_reply:
          'Olá, Marcos! Pedimos sinceras desculpas pelo atraso na sua consulta na Clínica Sorriso Cariacica. Valorizamos muito o seu tempo e já estamos revisando nosso agendamento em Campo Grande, Cariacica - ES para que isso não volte a acontecer. Se puder nos chamar no WhatsApp (27) 99988-7766, queremos acompanhar pessoalmente seu próximo atendimento.',
        tone: 'crise',
        created_at: hoursAgo(29),
      },
      {
        id: 'ai-3',
        business_id: businessId,
        reviewer_name: 'Juliana Costa',
        rating: 5,
        original_review:
          'Excelente clínica! Fiz limpeza dental e adorei o cuidado da Dra. Patrícia.',
        generated_reply:
          'Muito obrigado pelo carinho, Juliana! É uma alegria saber que você teve uma ótima experiência com sua limpeza dental na Clínica Sorriso Cariacica, em Campo Grande, Cariacica - ES. Quando quiser, venha conhecer também nossos protocolos de clareamento dental e avaliação de ortodontia — será um prazer recebê-la novamente!',
        tone: 'vendedor',
        created_at: hoursAgo(54),
      },
    ],
    qrInteractions: [
      {
        id: 'qr-1',
        business_id: businessId,
        selected_rating: 5,
        routed_to_google: true,
        customer_name: null,
        customer_phone: null,
        private_feedback: null,
        resolved: true,
        created_at: hoursAgo(2),
      },
      {
        id: 'qr-2',
        business_id: businessId,
        selected_rating: 5,
        routed_to_google: true,
        customer_name: null,
        customer_phone: null,
        private_feedback: null,
        resolved: true,
        created_at: hoursAgo(7),
      },
      {
        id: 'qr-3',
        business_id: businessId,
        selected_rating: 2,
        routed_to_google: false,
        customer_name: 'Roberto Almeida',
        customer_phone: '(27) 99812-3344',
        private_feedback:
          'O ar-condicionado da sala de espera estava desligado e a confirmação no WhatsApp demorou bastante.',
        resolved: false,
        created_at: hoursAgo(9),
      },
      {
        id: 'qr-4',
        business_id: businessId,
        selected_rating: 4,
        routed_to_google: true,
        customer_name: null,
        customer_phone: null,
        private_feedback: null,
        resolved: true,
        created_at: hoursAgo(18),
      },
      {
        id: 'qr-5',
        business_id: businessId,
        selected_rating: 3,
        routed_to_google: false,
        customer_name: 'Patrícia Lima',
        customer_phone: '(27) 99701-5520',
        private_feedback:
          'Gostei muito da dentista, porém tive dificuldade para estacionar perto da clínica e achei o orçamento um pouco corrido.',
        resolved: false,
        created_at: hoursAgo(32),
      },
      {
        id: 'qr-6',
        business_id: businessId,
        selected_rating: 5,
        routed_to_google: true,
        customer_name: null,
        customer_phone: null,
        private_feedback: null,
        resolved: true,
        created_at: hoursAgo(44),
      },
      {
        id: 'qr-7',
        business_id: businessId,
        selected_rating: 1,
        routed_to_google: false,
        customer_name: 'Eduardo Santos',
        customer_phone: '(27) 99655-0192',
        private_feedback:
          'Remarcaram minha avaliação de implante em cima da hora sem avisar com antecedência.',
        resolved: true,
        created_at: hoursAgo(76),
      },
    ],
    prospectedLeads,
  };
}

export function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoState;
    }
  } catch {
    // fallback to fresh state
  }
  const fresh = buildInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function saveDemoState(state: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function resetDemoState(): DemoState {
  const fresh = buildInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function generateDemoSeoReply(params: {
  business: Business;
  reviewerName?: string;
  rating: number;
  originalReview: string;
  tone: ReplyTone;
}): string {
  const { business, reviewerName, rating, originalReview, tone } = params;
  const firstName = reviewerName?.trim().split(' ')[0];
  const greeting = firstName ? `Olá, ${firstName}!` : 'Olá!';
  const kw1 = business.keywords[0] || business.niche.toLowerCase();
  const kw2 = business.keywords[1] || business.keywords[0] || 'nossos serviços';
  const reviewLower = originalReview.toLowerCase();

  // Detecta se alguma palavra-chave da empresa já aparece no texto
  const matchedKw =
    business.keywords.find((k) => reviewLower.includes(k.toLowerCase())) || kw1;

  if (tone === 'crise') {
    const whatsappNote = business.contact_whatsapp
      ? ` Por favor, chame nossa equipe no WhatsApp ${business.contact_whatsapp} para cuidarmos disso pessoalmente com você.`
      : ' Por favor, entre em contato diretamente conosco no privado para resolvermos isso da melhor forma possível.';

    return `${greeting} Pedimos sinceras desculpas pela experiência relatada na ${business.name}. Esse não é o padrão de atendimento em ${business.niche.toLowerCase()} que trabalhamos todos os dias para entregar em ${business.city_neighborhood}, e já levamos seu feedback à nossa equipe.${whatsappNote}`;
  }

  if (tone === 'vendedor') {
    const secondaryKw =
      business.keywords.find((k) => k.toLowerCase() !== matchedKw.toLowerCase()) || kw2;
    return `${greeting} Muito obrigado pela sua avaliação ${rating >= 4 ? 'incrível ' : ''}na ${business.name}! Ficamos muito felizes em saber que você aprovou nosso trabalho com ${matchedKw} aqui em ${business.city_neighborhood}. Na sua próxima visita, aproveite para conhecer também nosso serviço de ${secondaryKw} — será um prazer receber você novamente!`;
  }

  // cordial (padrão)
  return `${greeting} Muito obrigado pelo carinho e por compartilhar sua experiência na ${business.name}! É gratificante saber que nosso cuidado com ${matchedKw} fez a diferença para você em ${business.city_neighborhood}. Nossa equipe de ${business.niche.toLowerCase()} está sempre de portas abertas para te receber!`;
}

export function generateDemoTrojanPitch(lead: ProspectedLead): string {
  const reviewer = lead.sample_reviewer_name || 'um cliente recente';
  const cityHint = lead.address?.split('-').slice(-2).join('-').trim() || 'sua região';
  const nicheText = lead.niche?.toLowerCase() || 'atendimento';

  const suggestedReply = `Olá${lead.sample_reviewer_name ? `, ${lead.sample_reviewer_name.split(' ')[0]}` : ''}! Muito obrigado pela sua avaliação na ${lead.business_name}! Ficamos muito felizes com o seu retorno sobre nosso trabalho de ${nicheText} em ${cityHint}. Conte sempre com a nossa equipe!`;

  return `Olá! Tudo bem? Encontrei a *${lead.business_name}* aqui no Google Maps (ótimo trabalho nas avaliações!).

Reparei que a avaliação de *${reviewer}* ainda está sem resposta — e responder com palavras-chave do seu bairro ajuda bastante a subir nas buscas do Google.

Já deixei uma sugestão pronta para você copiar e colar lá hoje mesmo (sem custo):

"${suggestedReply}"

Eu criei o *RankLocal*, uma ferramenta simples que gera essas respostas em 1 clique e ainda coloca uma placa de QR Code no balcão que leva clientes 5 estrelas direto pro Google. Posso te mandar um vídeo rapidinho de 1 minuto mostrando como funciona?`;
}

export function demoGetPublicBusiness(slug: string): PublicBusiness | null {
  const state = loadDemoState();
  if (state.business && state.business.slug === slug.toLowerCase().trim()) {
    const { id, name, slug: s, niche, city_neighborhood, google_review_url } = state.business;
    return { id, name, slug: s, niche, city_neighborhood, google_review_url };
  }
  return null;
}

export function demoCheckMonthlyUsage(businessId: string): { used: number; limit: number } {
  const state = loadDemoState();
  const used = state.aiResponses.filter(
    (r) => r.business_id === businessId && isCurrentMonth(r.created_at)
  ).length;
  return { used, limit: MONTHLY_AI_LIMIT };
}

export function demoRunRadarSearch(filters: RadarSearchFilters): ProspectedLead[] {
  const state = loadDemoState();
  const niche = filters.niche.trim() || 'Clínica Odontológica';
  const city = filters.city_neighborhood.trim() || 'Cariacica - ES';

  // Gera 3 novos leads realistas contextualizados ao nicho/cidade buscados + filtra existentes
  const templates = [
    {
      suffix: 'Prime',
      street: 'Av. Central, 412',
      phone: '(27) 99821-4012',
      rating: 4.3,
      total_reviews: 68,
      unanswered_sample_count: 5,
      reviewer: 'Thiago Nogueira',
      review: `Ótimo serviço de ${niche.toLowerCase()}, pessoal educado e preço justo. Voltarei com certeza!`,
    },
    {
      suffix: 'Express',
      street: 'Rua Principal, 95',
      phone: '(27) 99740-1988',
      rating: 4.1,
      total_reviews: 39,
      unanswered_sample_count: 5,
      reviewer: 'Aline Machado',
      review: `Gostei bastante do atendimento em ${niche.toLowerCase()}, só o agendamento pelo telefone que demorou um pouco.`,
    },
    {
      suffix: 'Conceito',
      street: 'Av. Comercial, 1280',
      phone: '(27) 99603-5519',
      rating: 4.5,
      total_reviews: 52,
      unanswered_sample_count: 4,
      reviewer: 'Bruno Carvalho',
      review: `Lugar super organizado e profissionais de confiança. Recomendo para quem procura ${niche.toLowerCase()} na região.`,
    },
    {
      suffix: 'Popular',
      street: 'Rua das Flores, 34',
      phone: null,
      rating: 3.9,
      total_reviews: 22,
      unanswered_sample_count: 5,
      reviewer: 'Sandra Lopes',
      review: `Bom custo-benefício, atendimento ok.`,
    },
  ];

  const baseKey = `${niche.toLowerCase()}-${city.toLowerCase()}`.replace(/[^a-z0-9]/g, '_');

  const discovered: ProspectedLead[] = [];

  for (const tpl of templates) {
    if (tpl.rating < filters.min_rating || tpl.rating > filters.max_rating) continue;
    if (tpl.total_reviews < filters.min_reviews) continue;
    if (filters.only_with_phone && !tpl.phone) continue;
    if (filters.only_unanswered && tpl.unanswered_sample_count === 0) continue;

    const placeId = `demo_place_${baseKey}_${tpl.suffix.toLowerCase()}`;
    const existing = state.prospectedLeads.find((l) => l.google_place_id === placeId);
    if (existing) {
      discovered.push(existing);
      continue;
    }

    const baseLead: ProspectedLead = {
      id: `lead-${crypto.randomUUID().slice(0, 8)}`,
      google_place_id: placeId,
      business_name: `${niche} ${tpl.suffix}`,
      niche,
      address: `${tpl.street} - ${city}`,
      phone: tpl.phone,
      rating: tpl.rating,
      total_reviews: tpl.total_reviews,
      unanswered_sample_count: tpl.unanswered_sample_count,
      opportunity_score: 0,
      sample_unanswered_review: tpl.review,
      sample_reviewer_name: tpl.reviewer,
      generated_pitch: null,
      status: 'new',
      notes: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    baseLead.opportunity_score = calculateOpportunityScore(baseLead);
    baseLead.generated_pitch = generateDemoTrojanPitch(baseLead);

    state.prospectedLeads.unshift(baseLead);
    discovered.push(baseLead);
  }

  saveDemoState(state);
  return state.prospectedLeads;
}

export function demoUpdateLead(
  leadId: string,
  patch: Partial<Pick<ProspectedLead, 'status' | 'notes' | 'generated_pitch'>>
): ProspectedLead | null {
  const state = loadDemoState();
  const idx = state.prospectedLeads.findIndex((l) => l.id === leadId);
  if (idx === -1) return null;
  const updated: ProspectedLead = {
    ...state.prospectedLeads[idx],
    ...patch,
    updated_at: new Date().toISOString(),
  };
  state.prospectedLeads[idx] = updated;
  saveDemoState(state);
  return updated;
}

export function demoDeleteLeadStatusList(): LeadStatus[] {
  return ['new', 'contacted', 'trial', 'won', 'discarded'];
}
