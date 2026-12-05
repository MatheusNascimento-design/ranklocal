import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  HeartHandshake,
  ShieldAlert,
  TrendingUp,
  History,
  Tag,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { fetchAiResponses, generateReviewReply } from '../lib/api';
import type { AiResponse, ReplyTone } from '../types/database';
import { StarRating } from '../components/StarRating';
import { formatRelativeDate, isCurrentMonth, MONTHLY_AI_LIMIT } from '../lib/utils';

const TONE_OPTIONS: {
  id: ReplyTone;
  label: string;
  desc: string;
  icon: React.ElementType;
  activeClass: string;
}[] = [
  {
    id: 'cordial',
    label: 'Cordial & Acolhedor',
    desc: 'Ideal para 4–5★',
    icon: HeartHandshake,
    activeClass: 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500',
  },
  {
    id: 'crise',
    label: 'Contorno de Crise',
    desc: 'Empático (1–3★)',
    icon: ShieldAlert,
    activeClass: 'border-rose-500 bg-rose-50 text-rose-900 ring-1 ring-rose-500',
  },
  {
    id: 'vendedor',
    label: 'Vendedor Sutil',
    desc: 'Convida a outro serviço',
    icon: TrendingUp,
    activeClass: 'border-indigo-500 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500',
  },
];

const TONE_LABELS: Record<ReplyTone, string> = {
  cordial: 'Cordial',
  crise: 'Crise',
  vendedor: 'Vendedor',
};

export const AiGeneratorPage: React.FC = () => {
  const { business, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [tone, setTone] = useState<ReplyTone>('cordial');
  const [originalReview, setOriginalReview] = useState('');
  const [generatedReply, setGeneratedReply] = useState('');
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [history, setHistory] = useState<AiResponse[]>([]);
  const [toneFilter, setToneFilter] = useState<ReplyTone | 'all'>('all');

  useEffect(() => {
    if (!business) return;
    fetchAiResponses(business.id, isDemoMode).then(setHistory).catch(() => {});
  }, [business, isDemoMode]);

  if (!business) return null;

  const monthlyUsed = history.filter((r) => isCurrentMonth(r.created_at)).length;
  const quotaPercent = Math.min(100, Math.round((monthlyUsed / MONTHLY_AI_LIMIT) * 100));

  const handleRatingChange = (newRating: number) => {
    setRating(newRating);
    if (newRating <= 3) {
      setTone('crise');
    } else if (tone === 'crise') {
      setTone('cordial');
    }
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!originalReview.trim()) {
      showToast('Cole o texto da avaliação do cliente primeiro.', 'error');
      return;
    }

    setGenerating(true);
    try {
      const result = await generateReviewReply(
        {
          business,
          reviewerName,
          rating,
          originalReview,
          tone,
        },
        isDemoMode
      );
      setGeneratedReply(result.reply);
      setHistory((prev) => [result.record, ...prev]);
      showToast('Resposta otimizada para SEO Local gerada!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao gerar resposta.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast('Resposta copiada! Agora é só colar no Google Maps.');
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      showToast('Não foi possível copiar automaticamente. Selecione e copie o texto.', 'error');
    }
  };

  const fillExample = (type: 'positive' | 'negative') => {
    if (type === 'positive') {
      setReviewerName('Beatriz Almeida');
      setRating(5);
      setTone('cordial');
      setOriginalReview(
        'Atendimento nota 10! Equipe super pontual, ambiente limpo e acolhedor. Com certeza vou indicar para minha família.'
      );
    } else {
      setReviewerName('Henrique Dias');
      setRating(2);
      setTone('crise');
      setOriginalReview(
        'O serviço em si foi bom, mas achei o tempo de espera muito longo e ninguém avisou na recepção.'
      );
    }
  };

  const filteredHistory =
    toneFilter === 'all' ? history : history.filter((item) => item.tone === toneFilter);

  return (
    <div className="space-y-6">
      {/* Header + Quota */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            Gemini 3.5 Flash • SEO Local
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Gerador de Respostas IA
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Cole a avaliação do Google e gere respostas naturais com suas palavras-chave locais.
          </p>
        </div>

        <div className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm sm:w-56">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-600">Cota mensal</span>
            <span className="text-emerald-700">
              {monthlyUsed}/{MONTHLY_AI_LIMIT}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${quotaPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Active SEO Tags Banner */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1 font-bold text-slate-600">
          <Tag className="h-3.5 w-3.5 text-emerald-600" />
          SEO ativo:
        </span>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
          {business.city_neighborhood}
        </span>
        {business.keywords.map((kw) => (
          <span
            key={kw}
            className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700"
          >
            {kw}
          </span>
        ))}
      </div>

      {/* Form + Output Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleGenerate}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Dados da Avaliação
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => fillExample('positive')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
              >
                Exemplo 5★
              </button>
              <button
                type="button"
                onClick={() => fillExample('negative')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
              >
                Exemplo 2★
              </button>
            </div>
          </div>

          {/* Nota + Nome do Cliente */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Nota recebida *
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5">
                <StarRating value={rating} onChange={handleRatingChange} size="md" />
                <span className="ml-auto text-xs font-extrabold text-amber-600">{rating}.0</span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Nome do cliente (opcional)
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="Ex: Maria Clara"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
          </div>

          {/* Texto da Avaliação */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Texto da avaliação do Google *
            </label>
            <textarea
              rows={4}
              required
              value={originalReview}
              onChange={(e) => setOriginalReview(e.target.value)}
              placeholder="Cole aqui o comentário que o cliente escreveu no Google Maps..."
              className="w-full resize-none rounded-xl border border-slate-200 p-3.5 text-sm leading-relaxed focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Seletor de Tom de Voz (RF04) */}
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">Tom de Voz</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {TONE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTone(opt.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition sm:flex-col sm:items-start sm:gap-1 ${
                      active
                        ? opt.activeClass
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <div>
                      <p className="text-xs font-bold leading-tight">{opt.label}</p>
                      <p className="text-[11px] opacity-75">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {generating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Otimizando resposta com SEO Local...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Gerar Resposta Otimizada
              </>
            )}
          </button>
        </form>

        {/* Output Card */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Resposta Pronta
            </span>
            {generatedReply && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {generatedReply.length} caracteres
              </span>
            )}
          </div>

          {generatedReply ? (
            <div className="mt-3 flex flex-1 flex-col">
              <textarea
                rows={7}
                value={generatedReply}
                onChange={(e) => setGeneratedReply(e.target.value)}
                className="flex-1 resize-none rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 text-sm leading-relaxed text-slate-800 focus:border-emerald-500 focus:outline-none"
              />
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(generatedReply, 'current')}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                >
                  {copiedId === 'current' ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copiar Resposta
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => handleGenerate()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  title="Gerar outra opção"
                >
                  <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <Sparkles className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-800">
                Sua resposta aparecerá aqui
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Incluímos automaticamente o nome da empresa, bairro/cidade e palavras-chave
                estratégicas para impulsionar seu posicionamento no Google Maps.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* History Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-extrabold text-slate-900">
              Histórico de Respostas ({history.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'cordial', 'crise', 'vendedor'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setToneFilter(f)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  toneFilter === f
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f === 'all' ? 'Todos' : TONE_LABELS[f]}
              </button>
            ))}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <p className="mt-4 text-center text-xs text-slate-500">
            Nenhuma resposta registrada neste filtro ainda.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredHistory.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StarRating value={item.rating} size="sm" readOnly />
                    <span className="text-xs font-bold text-slate-800">
                      {item.reviewer_name || 'Cliente'}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 shadow-sm">
                      {TONE_LABELS[item.tone]}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatRelativeDate(item.created_at)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(item.generated_reply, item.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2 border-l-2 border-slate-300 pl-2.5 text-xs italic text-slate-500">
                  “{item.original_review}”
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-800">
                  {item.generated_reply}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
