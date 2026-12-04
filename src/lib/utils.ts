export const MONTHLY_AI_LIMIT = 150;
export const PLAN_PRICE_BRL = 59.9;
export const MRR_GOAL_BRL = 500;

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function sanitizeBrazilPhone(raw: string | null | undefined): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  return `55${digits}`;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const clean = sanitizeBrazilPhone(phone);
  const encoded = encodeURIComponent(message);
  if (!clean) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${clean}?text=${encoded}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin} min`;
  if (diffHours < 24) return `há ${diffHours}h`;
  if (diffDays === 1) return 'ontem';
  if (diffDays < 7) return `há ${diffDays} dias`;

  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatCurrencyBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function daysUntil(iso: string): number {
  const target = new Date(iso).getTime();
  const now = Date.now();
  return Math.max(0, Math.ceil((target - now) / 86400000));
}

export function isCurrentMonth(iso: string): boolean {
  const date = new Date(iso);
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

export interface ScoreBreakdownItem {
  label: string;
  points: number;
  achieved: boolean;
}

export function getScoreBreakdown(lead: {
  unanswered_sample_count: number;
  rating: number | null;
  total_reviews: number;
  phone: string | null;
}): ScoreBreakdownItem[] {
  const rating = lead.rating ?? 0;
  return [
    {
      label: 'Avaliações recentes sem resposta',
      points: 40,
      achieved: lead.unanswered_sample_count > 0,
    },
    {
      label: 'Nota entre 4.0 e 4.6 (alto potencial)',
      points: 30,
      achieved: rating >= 4.0 && rating <= 4.6,
    },
    {
      label: 'Mais de 30 avaliações no Google',
      points: 20,
      achieved: lead.total_reviews > 30,
    },
    {
      label: 'Possui telefone/WhatsApp cadastrado',
      points: 10,
      achieved: Boolean(lead.phone && lead.phone.trim().length >= 8),
    },
  ];
}

export function calculateOpportunityScore(lead: {
  unanswered_sample_count: number;
  rating: number | null;
  total_reviews: number;
  phone: string | null;
}): number {
  return getScoreBreakdown(lead).reduce((sum, item) => sum + (item.achieved ? item.points : 0), 0);
}

export function getPublicFunnelUrl(slug: string): string {
  if (typeof window === 'undefined') return `https://ranklocal.app/a/${slug}`;
  return `${window.location.origin}/a/${slug}`;
}
