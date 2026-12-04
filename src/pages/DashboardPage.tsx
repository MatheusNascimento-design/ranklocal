import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  QrCode,
  TrendingUp,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  MessageCircle,
  Radar,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchMonthlyMetrics } from '../lib/api';
import type { MonthlyMetrics, QrInteraction } from '../types/database';
import { StarRating } from '../components/StarRating';
import { buildWhatsAppUrl, daysUntil, formatRelativeDate, MONTHLY_AI_LIMIT } from '../lib/utils';

export const DashboardPage: React.FC = () => {
  const { business, profile, isDemoMode } = useAuth();
  const [metrics, setMetrics] = useState<MonthlyMetrics>({
    aiResponsesCount: 0,
    aiQuotaLimit: MONTHLY_AI_LIMIT,
    qrTotalScans: 0,
    routedToGoogleCount: 0,
    retainedCriticsCount: 0,
    pendingFeedbacksCount: 0,
  });
  const [recentFeedbacks, setRecentFeedbacks] = useState<QrInteraction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!business) return;
    let mounted = true;
    setLoading(true);
    fetchMonthlyMetrics(business.id, isDemoMode)
      .then((res) => {
        if (!mounted) return;
        setMetrics(res.metrics);
        setRecentFeedbacks(res.recentFeedbacks);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [business, isDemoMode]);

  if (!business) return null;

  const googlePct =
    metrics.qrTotalScans > 0
      ? Math.round((metrics.routedToGoogleCount / metrics.qrTotalScans) * 100)
      : 0;
  const aiQuotaPct = Math.min(
    100,
    Math.round((metrics.aiResponsesCount / metrics.aiQuotaLimit) * 100)
  );
  const trialDaysLeft = daysUntil(business.trial_ends_at);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Visão Geral do Mês
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {business.name}
          </h1>
          <p className="text-xs text-slate-500">
            {business.niche} • {business.city_neighborhood}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {business.subscription_status === 'trial' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              <Clock className="h-3.5 w-3.5" />
              Trial: {trialDaysLeft}d restantes
            </span>
          )}
          <Link
            to={`/a/${business.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Testar Filtro QR
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards (RF08) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Respostas IA</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {loading ? '—' : metrics.aiResponsesCount}
          </p>
          <div className="mt-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${aiQuotaPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] font-medium text-slate-400">
              {metrics.aiResponsesCount}/{metrics.aiQuotaLimit} cota mensal
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Escaneamentos QR</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <QrCode className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {loading ? '—' : metrics.qrTotalScans}
          </p>
          <p className="mt-2 text-[11px] font-medium text-slate-400">
            Interações no balcão este mês
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Enviados ao Google</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-2xl font-extrabold text-slate-900">
              {loading ? '—' : metrics.routedToGoogleCount}
            </p>
            {metrics.qrTotalScans > 0 && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                {googlePct}%
              </span>
            )}
          </div>
          <p className="mt-2 text-[11px] font-medium text-slate-400">Clientes 4 e 5 estrelas</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Críticas Retidas</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-2xl font-extrabold text-slate-900">
              {loading ? '—' : metrics.retainedCriticsCount}
            </p>
            {metrics.pendingFeedbacksCount > 0 && (
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                {metrics.pendingFeedbacksCount} pendente{metrics.pendingFeedbacksCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <p className="mt-2 text-[11px] font-medium text-slate-400">
            Notas 1–3★ protegidas no privado
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/gerador"
          className="group flex items-center justify-between rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-md shadow-emerald-600/15 transition hover:brightness-105"
        >
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
              <Sparkles className="h-3 w-3" /> 1 clique
            </span>
            <h2 className="mt-2 text-base font-extrabold">Responder Avaliação</h2>
            <p className="mt-0.5 text-xs text-emerald-50/90">
              Gere resposta otimizada para SEO Local agora.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>

        <Link
          to="/placa-qr"
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300"
        >
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
              <QrCode className="h-3 w-3" /> PDF A5/A4
            </span>
            <h2 className="mt-2 text-base font-extrabold text-slate-900">Placa de Balcão</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Baixe sua arte pronta para imprimir com filtro.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-emerald-600" />
        </Link>

        {profile?.is_admin ? (
          <Link
            to="/admin/radar"
            className="group flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 shadow-sm transition hover:bg-indigo-50 sm:col-span-2 lg:col-span-1"
          >
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                <Radar className="h-3 w-3" /> Admin
              </span>
              <h2 className="mt-2 text-base font-extrabold text-indigo-950">
                Radar de Prospecção
              </h2>
              <p className="mt-0.5 text-xs text-indigo-700">
                Busque comércios locais e envie abordagem WhatsApp.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-1" />
          </Link>
        ) : (
          <Link
            to="/feedbacks"
            className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 sm:col-span-2 lg:col-span-1"
          >
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                <ShieldAlert className="h-3 w-3" /> Caixa Privada
              </span>
              <h2 className="mt-2 text-base font-extrabold text-slate-900">Feedbacks 1–3★</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Resolva críticas diretamente no WhatsApp.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-emerald-600" />
          </Link>
        )}
      </div>

      {/* Recent Private Feedbacks */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Últimos Feedbacks Retidos (1–3★)
            </h2>
            <p className="text-xs text-slate-500">
              Reclamações filtradas pelo QR Code antes de irem para o Google.
            </p>
          </div>
          <Link
            to="/feedbacks"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
          >
            Ver todos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentFeedbacks.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
            <p className="mt-2 text-sm font-bold text-slate-800">
              Nenhuma crítica retida ainda
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Quando clientes avaliarem de 1 a 3 estrelas na sua placa QR, eles aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {recentFeedbacks.map((fb) => (
              <div
                key={fb.id}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StarRating value={fb.selected_rating} size="sm" readOnly />
                    <span className="text-xs font-bold text-slate-900">
                      {fb.customer_name || 'Cliente Anônimo'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      • {formatRelativeDate(fb.created_at)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        fb.resolved
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {fb.resolved ? 'Resolvido' : 'Pendente'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {fb.private_feedback || 'Cliente não deixou relato detalhado.'}
                  </p>
                </div>

                {fb.customer_phone && (
                  <a
                    href={buildWhatsAppUrl(
                      fb.customer_phone,
                      `Olá${fb.customer_name ? ` ${fb.customer_name.split(' ')[0]}` : ''}! Aqui é da ${business.name}. Recebemos seu feedback hoje e gostaríamos muito de conversar para resolver da melhor forma.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2 text-xs font-bold text-white shadow-sm hover:brightness-95"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
