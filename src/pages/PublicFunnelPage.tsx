import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  ExternalLink,
  CheckCircle2,
  HeartHandshake,
  Send,
  AlertTriangle,
} from 'lucide-react';
import { fetchPublicBusinessBySlug, submitPublicQrInteraction } from '../lib/api';
import type { PublicBusiness } from '../types/database';
import { StarRating } from '../components/StarRating';

const RATING_LABELS: Record<number, string> = {
  1: 'Muito insatisfeito',
  2: 'Insatisfeito',
  3: 'Regular',
  4: 'Muito bom!',
  5: 'Excelente! Adorei!',
};

type FunnelStep = 'rating' | 'google_redirect' | 'private_form' | 'private_done';

export const PublicFunnelPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [business, setBusiness] = useState<PublicBusiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<FunnelStep>('rating');

  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [privateFeedback, setPrivateFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(3);
  const [googleUrl, setGoogleUrl] = useState<string>('');

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    fetchPublicBusinessBySlug(slug)
      .then((data) => {
        setBusiness(data);
        if (data) setGoogleUrl(data.google_review_url);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (step !== 'google_redirect' || !googleUrl) return;
    if (countdown <= 0) {
      window.location.href = googleUrl;
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [step, countdown, googleUrl]);

  const handleSelectRating = async (rating: number) => {
    if (!business || submitting) return;
    setSelectedRating(rating);
    setError(null);

    if (rating >= 4) {
      setSubmitting(true);
      try {
        const res = await submitPublicQrInteraction({
          slug: business.slug,
          selectedRating: rating,
        });
        setGoogleUrl(res.googleReviewUrl);
        setCountdown(3);
        setStep('google_redirect');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao registrar avaliação.');
      } finally {
        setSubmitting(false);
      }
    } else {
      setStep('private_form');
    }
  };

  const handlePrivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business) return;
    setSubmitting(true);
    setError(null);

    try {
      await submitPublicQrInteraction({
        slug: business.slug,
        selectedRating,
        customerName,
        customerPhone,
        privateFeedback,
      });
      setStep('private_done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar seu relato.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-3 text-lg font-extrabold text-slate-900">Link não encontrado</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Não encontramos nenhuma empresa cadastrada para{' '}
            <code className="font-mono">/a/{slug}</code>.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white"
          >
            Ir para o RankLocal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-emerald-50/70 via-white to-slate-100 px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
        {/* Business Identity */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <MapPin className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
            {business.name}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            {business.niche} • {business.city_neighborhood}
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* STEP 1: Rating Selection */}
        {step === 'rating' && (
          <div className="mt-7 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              Como foi sua experiência hoje?
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Toque nas estrelas abaixo para nos avaliar rapidamente.
            </p>

            <div className="mt-6 flex justify-center">
              <StarRating value={selectedRating} onChange={handleSelectRating} size="xl" />
            </div>

            <p className="mt-3 min-h-[20px] text-xs font-semibold text-amber-600">
              {selectedRating > 0 ? RATING_LABELS[selectedRating] : 'Selecione de 1 a 5 estrelas'}
            </p>
          </div>
        )}

        {/* STEP 2A: 4-5 Stars -> Redirect to Google */}
        {step === 'google_redirect' && (
          <div className="mt-7 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">
              Que alegria saber disso!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sua avaliação no Google ajuda muito o nosso trabalho local. Estamos te levando para o
              Google em <strong>{countdown}s</strong>...
            </p>

            <a
              href={googleUrl}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700"
            >
              Avaliar agora no Google
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}

        {/* STEP 2B: 1-3 Stars -> Private Feedback Form */}
        {step === 'private_form' && (
          <form onSubmit={handlePrivateSubmit} className="mt-6 space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-center">
              <div className="flex justify-center">
                <StarRating value={selectedRating} onChange={handleSelectRating} size="md" />
              </div>
              <h2 className="mt-2 text-base font-extrabold text-slate-900">
                Sentimos muito! Conte o que aconteceu para melhorarmos
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Sua mensagem vai diretamente para a gerência da {business.name}.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Seu nome *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Como podemos te chamar?"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                WhatsApp (opcional — para retornarmos)
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="(27) 99999-9999"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                O que podemos melhorar? *
              </label>
              <textarea
                rows={4}
                required
                value={privateFeedback}
                onChange={(e) => setPrivateFeedback(e.target.value)}
                placeholder="Conte brevemente o ocorrido..."
                className="w-full resize-none rounded-xl border border-slate-200 p-3.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Enviando...' : 'Enviar Feedback Privado'}
            </button>
          </form>
        )}

        {/* STEP 3: Private Done */}
        {step === 'private_done' && (
          <div className="mt-7 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <HeartHandshake className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">
              Obrigado pelo seu relato!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sua opinião é muito importante para evoluirmos. A gerência da{' '}
              <strong>{business.name}</strong> já recebeu sua mensagem e vai analisar com carinho.
            </p>
          </div>
        )}
      </div>

      <p className="mt-6 text-[11px] font-medium text-slate-400">
        Protegido por <span className="font-bold text-slate-500">RankLocal</span>
      </p>
    </div>
  );
};
