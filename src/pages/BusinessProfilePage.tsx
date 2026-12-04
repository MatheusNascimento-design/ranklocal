import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Tag,
  Link2,
  Phone,
  Plus,
  X,
  Save,
  ExternalLink,
  HelpCircle,
  CreditCard,
  Shield,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { saveBusiness } from '../lib/api';
import { BILLING_CHECKOUT_URL } from '../lib/supabase';
import { daysUntil, getPublicFunnelUrl, slugify } from '../lib/utils';

const NICHE_PRESETS = [
  'Clínica Odontológica',
  'Oficina Mecânica',
  'Barbearia',
  'Pet Shop',
  'Restaurante',
  'Clínica Estética',
  'Salão de Beleza',
  'Academia',
];

interface BusinessProfilePageProps {
  isOnboarding?: boolean;
}

export const BusinessProfilePage: React.FC<BusinessProfilePageProps> = ({
  isOnboarding = false,
}) => {
  const { user, business, profile, isDemoMode, setBusinessState, toggleDemoAdmin, resetDemo } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(business?.name ?? '');
  const [slug, setSlug] = useState(business?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(business?.slug));
  const [niche, setNiche] = useState(business?.niche ?? '');
  const [cityNeighborhood, setCityNeighborhood] = useState(business?.city_neighborhood ?? '');
  const [keywords, setKeywords] = useState<string[]>(business?.keywords ?? []);
  const [keywordInput, setKeywordInput] = useState('');
  const [googleReviewUrl, setGoogleReviewUrl] = useState(business?.google_review_url ?? '');
  const [contactWhatsapp, setContactWhatsapp] = useState(business?.contact_whatsapp ?? '');
  const [showGoogleTip, setShowGoogleTip] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (business) {
      setName(business.name);
      setSlug(business.slug);
      setSlugTouched(true);
      setNiche(business.niche);
      setCityNeighborhood(business.city_neighborhood);
      setKeywords(business.keywords);
      setGoogleReviewUrl(business.google_review_url);
      setContactWhatsapp(business.contact_whatsapp ?? '');
    }
  }, [business]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const addKeyword = () => {
    const clean = keywordInput.trim();
    if (!clean) return;
    if (keywords.length >= 5) {
      showToast('Máximo de 5 palavras-chave estratégicas permitidas.', 'info');
      return;
    }
    if (keywords.some((k) => k.toLowerCase() === clean.toLowerCase())) {
      setKeywordInput('');
      return;
    }
    setKeywords((prev) => [...prev, clean]);
    setKeywordInput('');
  };

  const removeKeyword = (kw: string) => {
    setKeywords((prev) => prev.filter((k) => k !== kw));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!slugify(slug || name)) {
      showToast('Informe um nome ou slug válido para gerar seu link público.', 'error');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveBusiness(
        {
          id: business?.id,
          owner_id: user.id,
          name,
          slug: slugify(slug || name),
          niche,
          city_neighborhood: cityNeighborhood,
          keywords,
          google_review_url: googleReviewUrl,
          contact_whatsapp: contactWhatsapp || null,
        },
        isDemoMode
      );
      setBusinessState(saved);
      showToast(
        isOnboarding
          ? 'Negócio configurado com sucesso! Bem-vindo ao RankLocal.'
          : 'Perfil SEO atualizado com sucesso!'
      );
      if (isOnboarding) {
        navigate('/');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao salvar perfil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const previewSlug = slugify(slug || name || 'sua-empresa');

  return (
    <div className={isOnboarding ? 'min-h-screen bg-slate-50 px-4 py-8' : ''}>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <Building2 className="h-3.5 w-3.5" />
            {isOnboarding ? 'Passo Único • Onboarding' : 'Configurações & SEO Local'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            {isOnboarding ? 'Configure o Perfil SEO da sua Empresa' : 'Perfil SEO da Empresa'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Essas informações alimentam a IA de respostas para posicionar seu negócio no topo do
            Google Maps e configuram sua placa QR Code.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          {/* Nome + Slug */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Nome da Empresa *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ex: Clínica Sorriso Cariacica"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Slug Único do QR Code *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="clinica-sorriso-cariacica"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <p className="mt-1 truncate text-[11px] text-slate-500">
                Link público:{' '}
                <span className="font-semibold text-emerald-700">
                  {getPublicFunnelUrl(previewSlug)}
                </span>
              </p>
            </div>
          </div>

          {/* Nicho */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Nicho / Segmento *
            </label>
            <input
              type="text"
              required
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Ex: Clínica Odontológica, Oficina Mecânica..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {NICHE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNiche(preset)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    niche === preset
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Cidade e Bairro */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              Cidade e Bairro principal *
            </label>
            <input
              type="text"
              required
              value={cityNeighborhood}
              onChange={(e) => setCityNeighborhood(e.target.value)}
              placeholder="Ex: Campo Grande, Cariacica - ES"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Palavras-chave SEO (até 5) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Tag className="h-3.5 w-3.5 text-emerald-600" />
                Palavras-chave estratégicas (SEO Local)
              </label>
              <span className="text-[11px] font-semibold text-slate-400">
                {keywords.length}/5 tags
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addKeyword();
                  }
                }}
                disabled={keywords.length >= 5}
                placeholder="Ex: implante dentário, clareamento..."
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-50"
              />
              <button
                type="button"
                onClick={addKeyword}
                disabled={keywords.length >= 5 || !keywordInput.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                Adicionar
              </button>
            </div>

            {keywords.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {keywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                  >
                    {kw}
                    <button
                      type="button"
                      onClick={() => removeKeyword(kw)}
                      className="rounded-full p-0.5 hover:bg-emerald-200/60"
                      aria-label={`Remover ${kw}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Google Review URL */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Link2 className="h-3.5 w-3.5 text-emerald-600" />
                Link direto de avaliação do Google Meu Negócio *
              </label>
              <button
                type="button"
                onClick={() => setShowGoogleTip((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Como encontrar?
              </button>
            </div>
            <input
              type="url"
              required
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/SEU-CODIGO/review"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {showGoogleTip && (
              <div className="mt-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-900">
                Pesquise o nome da sua empresa no Google (logado na conta dona do perfil), clique em{' '}
                <strong>“Pedir avaliações”</strong> e copie o link curto{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono">g.page/r/.../review</code>.
              </div>
            )}
          </div>

          {/* WhatsApp de Contato */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Phone className="h-3.5 w-3.5 text-emerald-600" />
              WhatsApp de contato (para alertas e contorno de crise)
            </label>
            <input
              type="tel"
              value={contactWhatsapp}
              onChange={(e) => setContactWhatsapp(e.target.value)}
              placeholder="Ex: (27) 99988-7766"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving
              ? 'Salvando...'
              : isOnboarding
                ? 'Salvar e Ir para o Dashboard'
                : 'Salvar Alterações do Perfil SEO'}
          </button>
        </form>

        {/* Assinatura & Controles extras (somente em Configurações) */}
        {!isOnboarding && business && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-900">
                <CreditCard className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold">Assinatura RankLocal Pro</h2>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Status atual:{' '}
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold uppercase text-emerald-700">
                  {business.subscription_status === 'trial'
                    ? `Teste (${daysUntil(business.trial_ends_at)}d restantes)`
                    : business.subscription_status === 'active'
                      ? 'Ativo'
                      : 'Pagamento pendente'}
                </span>
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Plano único R$ 59,90/mês via PIX recorrente ou Cartão (Asaas / Mercado Pago).
              </p>
              <a
                href={BILLING_CHECKOUT_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Gerenciar / Assinar Plano
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {isDemoMode && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                <div className="flex items-center gap-2 text-amber-950">
                  <Shield className="h-4 w-4 text-amber-700" />
                  <h2 className="text-sm font-bold">Controles do Modo Demo</h2>
                </div>
                <p className="mt-1.5 text-xs text-amber-800">
                  Alterne o perfil de administrador para testar o acesso ao Radar (`/admin/radar`)
                  ou restaure os dados iniciais.
                </p>
                <div className="mt-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleDemoAdmin();
                      showToast(
                        profile?.is_admin
                          ? 'Modo Admin desativado (visão lojista).'
                          : 'Modo Admin ativado (Radar liberado).',
                        'info'
                      );
                    }}
                    className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    is_admin: {profile?.is_admin ? 'ATIVO (Desativar)' : 'INATIVO (Ativar)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetDemo();
                      showToast('Dados de demonstração resetados!', 'info');
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-3 py-2 text-xs font-bold text-white hover:bg-amber-950"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Resetar Dados Demo
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
