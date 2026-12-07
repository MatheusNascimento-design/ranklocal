import type {
  AiResponse,
  Business,
  LeadStatus,
  MonthlyMetrics,
  ProspectedLead,
  PublicBusiness,
  QrInteraction,
  RadarSearchFilters,
  ReplyTone,
} from '../types/database';
import {
  demoCheckMonthlyUsage,
  demoGetPublicBusiness,
  demoRunRadarSearch,
  demoUpdateLead,
  generateDemoSeoReply,
  generateDemoTrojanPitch,
  loadDemoState,
  saveDemoState,
} from './demoStore';
import { supabase } from './supabase';
import { calculateOpportunityScore, isCurrentMonth, MONTHLY_AI_LIMIT, slugify } from './utils';

export interface SaveBusinessInput {
  id?: string;
  owner_id: string;
  name: string;
  slug: string;
  niche: string;
  city_neighborhood: string;
  keywords: string[];
  google_review_url: string;
  contact_whatsapp: string | null;
}

export async function saveBusiness(
  input: SaveBusinessInput,
  isDemo: boolean
): Promise<Business> {
  const cleanSlug = slugify(input.slug || input.name);
  const cleanKeywords = input.keywords
    .map((k) => k.trim())
    .filter(Boolean)
    .slice(0, 5);

  if (isDemo || !supabase) {
    const state = loadDemoState();
    const now = new Date().toISOString();
    const updated: Business = state.business
      ? {
          ...state.business,
          name: input.name.trim(),
          slug: cleanSlug,
          niche: input.niche.trim(),
          city_neighborhood: input.city_neighborhood.trim(),
          keywords: cleanKeywords,
          google_review_url: input.google_review_url.trim(),
          contact_whatsapp: input.contact_whatsapp?.trim() || null,
        }
      : {
          id: `demo-biz-${crypto.randomUUID().slice(0, 8)}`,
          owner_id: input.owner_id,
          name: input.name.trim(),
          slug: cleanSlug,
          niche: input.niche.trim(),
          city_neighborhood: input.city_neighborhood.trim(),
          keywords: cleanKeywords,
          google_review_url: input.google_review_url.trim(),
          contact_whatsapp: input.contact_whatsapp?.trim() || null,
          subscription_status: 'trial',
          trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
          created_at: now,
        };
    state.business = updated;
    saveDemoState(state);
    return updated;
  }

  if (input.id) {
    const { data, error } = await supabase
      .from('businesses')
      .update({
        name: input.name.trim(),
        slug: cleanSlug,
        niche: input.niche.trim(),
        city_neighborhood: input.city_neighborhood.trim(),
        keywords: cleanKeywords,
        google_review_url: input.google_review_url.trim(),
        contact_whatsapp: input.contact_whatsapp?.trim() || null,
      })
      .eq('id', input.id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Este slug já está em uso por outra empresa. Escolha outro.');
      }
      throw new Error(error.message);
    }
    return data as Business;
  }

  const { data, error } = await supabase
    .from('businesses')
    .insert({
      owner_id: input.owner_id,
      name: input.name.trim(),
      slug: cleanSlug,
      niche: input.niche.trim(),
      city_neighborhood: input.city_neighborhood.trim(),
      keywords: cleanKeywords,
      google_review_url: input.google_review_url.trim(),
      contact_whatsapp: input.contact_whatsapp?.trim() || null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Este slug já está em uso por outra empresa. Escolha outro.');
    }
    throw new Error(error.message);
  }
  return data as Business;
}

export async function fetchAiResponses(
  businessId: string,
  isDemo: boolean
): Promise<AiResponse[]> {
  if (isDemo || !supabase) {
    const state = loadDemoState();
    return state.aiResponses
      .filter((r) => r.business_id === businessId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  const { data, error } = await supabase
    .from('ai_responses')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return (data ?? []) as AiResponse[];
}

async function extractFunctionErrorMessage(
  error: unknown,
  fallback: string
): Promise<string> {
  if (error && typeof error === 'object' && 'context' in error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = await ctx.clone().json();
        if (body?.error) return String(body.error);
        if (body?.message) return String(body.message);
      } catch {
        try {
          const text = await ctx.clone().text();
          if (text) return `${fallback} (${ctx.status}): ${text.slice(0, 140)}`;
        } catch {
          // ignore
        }
      }
      return `${fallback} (HTTP ${ctx.status})`;
    }
  }
  return error instanceof Error ? error.message : fallback;
}

export async function generateReviewReply(
  params: {
    business: Business;
    reviewerName?: string;
    rating: number;
    originalReview: string;
    tone: ReplyTone;
  },
  isDemo: boolean
): Promise<{ reply: string; record: AiResponse; monthlyUsed: number; monthlyLimit: number }> {
  if (isDemo || !supabase) {
    await new Promise((resolve) => setTimeout(resolve, 750));
    const usage = demoCheckMonthlyUsage(params.business.id);
    if (usage.used >= usage.limit) {
      throw new Error(
        `Limite mensal de ${usage.limit} gerações atingido. Sua cota renova no dia 1º.`
      );
    }

    const reply = generateDemoSeoReply(params);
    const record: AiResponse = {
      id: `ai-${crypto.randomUUID().slice(0, 8)}`,
      business_id: params.business.id,
      reviewer_name: params.reviewerName?.trim() || null,
      rating: params.rating,
      original_review: params.originalReview.trim(),
      generated_reply: reply,
      tone: params.tone,
      created_at: new Date().toISOString(),
    };

    const state = loadDemoState();
    state.aiResponses.unshift(record);
    saveDemoState(state);

    return {
      reply,
      record,
      monthlyUsed: usage.used + 1,
      monthlyLimit: usage.limit,
    };
  }

  const { data, error } = await supabase.functions.invoke('generate-review-reply', {
    body: {
      business_id: params.business.id,
      reviewer_name: params.reviewerName?.trim() || undefined,
      rating: params.rating,
      original_review: params.originalReview.trim(),
      tone: params.tone,
    },
  });

  if (error) {
    throw new Error(
      await extractFunctionErrorMessage(error, 'Erro ao chamar função de geração com IA.')
    );
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return {
    reply: data.reply as string,
    record: data.record as AiResponse,
    monthlyUsed: Number(data.monthly_used ?? 0),
    monthlyLimit: Number(data.monthly_limit ?? MONTHLY_AI_LIMIT),
  };
}

export async function fetchQrInteractions(
  businessId: string,
  isDemo: boolean
): Promise<QrInteraction[]> {
  if (isDemo || !supabase) {
    const state = loadDemoState();
    return state.qrInteractions
      .filter((i) => i.business_id === businessId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  const { data, error } = await supabase
    .from('qr_interactions')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw new Error(error.message);
  return (data ?? []) as QrInteraction[];
}

export async function toggleFeedbackResolved(
  interactionId: string,
  resolved: boolean,
  isDemo: boolean
): Promise<void> {
  if (isDemo || !supabase) {
    const state = loadDemoState();
    const item = state.qrInteractions.find((q) => q.id === interactionId);
    if (item) {
      item.resolved = resolved;
      saveDemoState(state);
    }
    return;
  }

  const { error } = await supabase
    .from('qr_interactions')
    .update({ resolved })
    .eq('id', interactionId);

  if (error) throw new Error(error.message);
}

export async function fetchMonthlyMetrics(
  businessId: string,
  isDemo: boolean
): Promise<{
  metrics: MonthlyMetrics;
  recentFeedbacks: QrInteraction[];
}> {
  const [aiList, qrList] = await Promise.all([
    fetchAiResponses(businessId, isDemo),
    fetchQrInteractions(businessId, isDemo),
  ]);

  const monthAi = aiList.filter((r) => isCurrentMonth(r.created_at));
  const monthQr = qrList.filter((q) => isCurrentMonth(q.created_at));
  const privateFeedbacks = qrList.filter((q) => !q.routed_to_google);

  return {
    metrics: {
      aiResponsesCount: monthAi.length,
      aiQuotaLimit: MONTHLY_AI_LIMIT,
      qrTotalScans: monthQr.length,
      routedToGoogleCount: monthQr.filter((q) => q.routed_to_google).length,
      retainedCriticsCount: monthQr.filter((q) => !q.routed_to_google).length,
      pendingFeedbacksCount: privateFeedbacks.filter((q) => !q.resolved).length,
    },
    recentFeedbacks: privateFeedbacks.slice(0, 4),
  };
}

// ============================================================================
// Página Pública /a/:slug (funciona sem login em Supabase e também no Modo Demo)
// ============================================================================
export async function fetchPublicBusinessBySlug(slug: string): Promise<PublicBusiness | null> {
  if (supabase) {
    const { data, error } = await supabase.rpc('get_public_business_by_slug', {
      p_slug: slug,
    });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data[0] as PublicBusiness;
    }
  }
  // Fallback para empresa do Modo Demo local
  return demoGetPublicBusiness(slug);
}

export async function submitPublicQrInteraction(params: {
  slug: string;
  selectedRating: number;
  customerName?: string;
  customerPhone?: string;
  privateFeedback?: string;
}): Promise<{ routedToGoogle: boolean; googleReviewUrl: string }> {
  if (supabase) {
    const { data, error } = await supabase.rpc('submit_qr_interaction', {
      p_slug: params.slug,
      p_selected_rating: params.selectedRating,
      p_customer_name: params.customerName?.trim() || null,
      p_customer_phone: params.customerPhone?.trim() || null,
      p_private_feedback: params.privateFeedback?.trim() || null,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      return {
        routedToGoogle: Boolean(data[0].routed_to_google),
        googleReviewUrl: String(data[0].google_review_url),
      };
    }
  }

  // Fallback Demo local
  const state = loadDemoState();
  if (!state.business || state.business.slug !== params.slug.toLowerCase().trim()) {
    throw new Error('Empresa não encontrada para este link.');
  }

  const routedToGoogle = params.selectedRating >= 4;
  state.qrInteractions.unshift({
    id: `qr-${crypto.randomUUID().slice(0, 8)}`,
    business_id: state.business.id,
    selected_rating: params.selectedRating,
    routed_to_google: routedToGoogle,
    customer_name: params.customerName?.trim() || null,
    customer_phone: params.customerPhone?.trim() || null,
    private_feedback: params.privateFeedback?.trim() || null,
    resolved: routedToGoogle,
    created_at: new Date().toISOString(),
  });
  saveDemoState(state);

  return {
    routedToGoogle,
    googleReviewUrl: state.business.google_review_url,
  };
}

// ============================================================================
// Módulo 5: Radar de Prospecção Local (Admin)
// ============================================================================
export async function fetchProspectedLeads(isDemo: boolean): Promise<ProspectedLead[]> {
  if (isDemo || !supabase) {
    const state = loadDemoState();
    return [...state.prospectedLeads].sort((a, b) => b.opportunity_score - a.opportunity_score);
  }

  const { data, error } = await supabase
    .from('prospected_leads')
    .select('*')
    .order('opportunity_score', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as ProspectedLead[];
}

export async function runRadarSearch(
  filters: RadarSearchFilters,
  isDemo: boolean
): Promise<{ leads: ProspectedLead[]; totalScanned: number }> {
  if (isDemo || !supabase) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    const leads = demoRunRadarSearch(filters);
    return { leads, totalScanned: 18 };
  }

  const { data, error } = await supabase.functions.invoke('radar-search', {
    body: {
      action: 'search',
      ...filters,
    },
  });

  if (error) {
    throw new Error(
      await extractFunctionErrorMessage(error, 'Erro ao executar varredura no Radar.')
    );
  }
  if (data?.error) throw new Error(data.error);

  const allLeads = await fetchProspectedLeads(false);
  return {
    leads: allLeads,
    totalScanned: Number(data?.total_scanned ?? 0),
  };
}

export async function generateLeadPitch(
  lead: ProspectedLead,
  isDemo: boolean
): Promise<ProspectedLead> {
  if (isDemo || !supabase) {
    await new Promise((resolve) => setTimeout(resolve, 650));
    const pitch = generateDemoTrojanPitch(lead);
    const updated = demoUpdateLead(lead.id, { generated_pitch: pitch });
    if (!updated) throw new Error('Lead não encontrado.');
    return updated;
  }

  const { data, error } = await supabase.functions.invoke('radar-search', {
    body: {
      action: 'generate_pitch',
      lead_id: lead.id,
    },
  });

  if (error) {
    throw new Error(await extractFunctionErrorMessage(error, 'Erro ao gerar abordagem.'));
  }
  if (data?.error) throw new Error(data.error);
  return data.lead as ProspectedLead;
}

export interface CreateManualLeadInput {
  business_name: string;
  niche: string;
  address: string;
  phone: string;
  rating: number | null;
  total_reviews: number;
  has_unanswered_reviews: boolean;
  sample_reviewer_name: string;
  sample_unanswered_review: string;
  auto_generate_pitch: boolean;
}

export async function createManualLead(
  input: CreateManualLeadInput,
  isDemo: boolean
): Promise<ProspectedLead> {
  const unansweredSampleCount = input.has_unanswered_reviews ? 5 : 0;
  const phoneClean = input.phone.trim() || null;
  const score = calculateOpportunityScore({
    unanswered_sample_count: unansweredSampleCount,
    rating: input.rating,
    total_reviews: input.total_reviews,
    phone: phoneClean,
  });

  const placeId = `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  if (isDemo || !supabase) {
    const state = loadDemoState();
    const now = new Date().toISOString();
    const newLead: ProspectedLead = {
      id: `lead-${crypto.randomUUID().slice(0, 8)}`,
      google_place_id: placeId,
      business_name: input.business_name.trim(),
      niche: input.niche.trim() || null,
      address: input.address.trim() || null,
      phone: phoneClean,
      rating: input.rating,
      total_reviews: input.total_reviews,
      unanswered_sample_count: unansweredSampleCount,
      opportunity_score: score,
      sample_unanswered_review: input.sample_unanswered_review.trim() || null,
      sample_reviewer_name: input.sample_reviewer_name.trim() || null,
      generated_pitch: null,
      status: 'new',
      notes: '',
      created_at: now,
      updated_at: now,
    };
    if (input.auto_generate_pitch) {
      newLead.generated_pitch = generateDemoTrojanPitch(newLead);
    }
    state.prospectedLeads.unshift(newLead);
    saveDemoState(state);
    return newLead;
  }

  const { data, error } = await supabase
    .from('prospected_leads')
    .insert({
      google_place_id: placeId,
      business_name: input.business_name.trim(),
      niche: input.niche.trim() || null,
      address: input.address.trim() || null,
      phone: phoneClean,
      rating: input.rating,
      total_reviews: input.total_reviews,
      unanswered_sample_count: unansweredSampleCount,
      opportunity_score: score,
      sample_unanswered_review: input.sample_unanswered_review.trim() || null,
      sample_reviewer_name: input.sample_reviewer_name.trim() || null,
      status: 'new',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  let created = data as ProspectedLead;
  if (input.auto_generate_pitch) {
    try {
      created = await generateLeadPitch(created, false);
    } catch {
      // Se falhar a geração automática, mantém o lead salvo normalmente
    }
  }
  return created;
}

export async function updateLead(
  leadId: string,
  patch: Partial<Pick<ProspectedLead, 'status' | 'notes' | 'generated_pitch'>>,
  isDemo: boolean
): Promise<ProspectedLead> {
  if (isDemo || !supabase) {
    const updated = demoUpdateLead(leadId, patch);
    if (!updated) throw new Error('Lead não encontrado.');
    return updated;
  }

  const { data, error } = await supabase
    .from('prospected_leads')
    .update(patch)
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as ProspectedLead;
}

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  new: {
    label: 'Novo',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  contacted: {
    label: 'Abordado',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  trial: {
    label: 'Em Teste',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  won: {
    label: 'Cliente Ativo',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  discarded: {
    label: 'Descartado',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};
