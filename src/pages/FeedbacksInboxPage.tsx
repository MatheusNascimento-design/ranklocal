import React, { useEffect, useState } from 'react';
import {
  MessageSquareWarning,
  MessageCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { fetchQrInteractions, toggleFeedbackResolved } from '../lib/api';
import type { QrInteraction } from '../types/database';
import { StarRating } from '../components/StarRating';
import { buildWhatsAppUrl, formatRelativeDate } from '../lib/utils';

type FeedbackFilter = 'all' | 'pending' | 'resolved';

export const FeedbacksInboxPage: React.FC = () => {
  const { business, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const [feedbacks, setFeedbacks] = useState<QrInteraction[]>([]);
  const [filter, setFilter] = useState<FeedbackFilter>('all');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!business) return;
    setLoading(true);
    fetchQrInteractions(business.id, isDemoMode)
      .then((list) => setFeedbacks(list.filter((i) => !i.routed_to_google)))
      .finally(() => setLoading(false));
  }, [business, isDemoMode]);

  if (!business) return null;

  const pendingCount = feedbacks.filter((f) => !f.resolved).length;
  const resolvedCount = feedbacks.filter((f) => f.resolved).length;

  const filtered = feedbacks.filter((f) => {
    if (filter === 'pending') return !f.resolved;
    if (filter === 'resolved') return f.resolved;
    return true;
  });

  const handleToggle = async (item: QrInteraction) => {
    setUpdatingId(item.id);
    const nextResolved = !item.resolved;
    try {
      await toggleFeedbackResolved(item.id, nextResolved, isDemoMode);
      setFeedbacks((prev) =>
        prev.map((f) => (f.id === item.id ? { ...f, resolved: nextResolved } : f))
      );
      showToast(
        nextResolved ? 'Feedback marcado como resolvido!' : 'Feedback reaberto como pendente.',
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
          <MessageSquareWarning className="h-3.5 w-3.5" />
          Caixa de Feedbacks Privados (1–3★)
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
          Reclamações Retidas pelo Filtro
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Resolva insatisfações diretamente no WhatsApp e reconquiste o cliente antes de virar
          uma avaliação negativa pública.
        </p>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['all', `Todos (${feedbacks.length})`],
            ['pending', `Pendentes (${pendingCount})`],
            ['resolved', `Resolvidos (${resolvedCount})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              filter === key
                ? 'bg-slate-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-emerald-500" />
          <h2 className="mt-3 text-base font-extrabold text-slate-900">
            Nenhum feedback nesta categoria
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tudo limpo por aqui! Quando um cliente enviar um relato de 1 a 3 estrelas pelo QR
            Code, ele aparecerá nesta lista.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((item) => {
            const firstName = item.customer_name?.trim().split(' ')[0];
            const waText = `Olá${firstName ? `, ${firstName}` : ''}! Aqui é da ${business.name}. Recebemos o seu feedback sobre o atendimento de hoje e queremos pedir desculpas e resolver isso da melhor forma possível para você. Podemos conversar rapidinho?`;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                  item.resolved ? 'border-slate-200 opacity-85' : 'border-amber-200/90'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRating value={item.selected_rating} size="sm" readOnly />
                      <span className="text-sm font-extrabold text-slate-900">
                        {item.customer_name || 'Cliente Anônimo'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.resolved
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {item.resolved ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Resolvido
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" />
                            Pendente
                          </>
                        )}
                      </span>
                    </div>

                    <p className="text-[11px] font-medium text-slate-400">
                      Recebido {formatRelativeDate(item.created_at)}
                      {item.customer_phone ? ` • Tel: ${item.customer_phone}` : ' • Sem WhatsApp informado'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.customer_phone && (
                      <a
                        href={buildWhatsAppUrl(item.customer_phone, waText)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-95"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Chamar no WhatsApp
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={updatingId === item.id}
                      onClick={() => handleToggle(item)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:opacity-50 ${
                        item.resolved
                          ? 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {item.resolved ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reabrir
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Marcar Resolvido
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                  {item.private_feedback || 'O cliente não escreveu comentários adicionais.'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
