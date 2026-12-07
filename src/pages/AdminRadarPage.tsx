import React, { useEffect, useMemo, useState } from 'react';
import {
  Radar,
  Search,
  Sparkles,
  MessageCircle,
  Phone,
  MapPin,
  Star,
  Copy,
  Check,
  LayoutList,
  Columns3,
  X,
  RefreshCw,
  Target,
  StickyNote,
  CheckCircle2,
  ShieldAlert,
  SlidersHorizontal,
  Plus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  createManualLead,
  fetchProspectedLeads,
  generateLeadPitch,
  LEAD_STATUS_META,
  runRadarSearch,
  updateLead,
} from '../lib/api';
import type { LeadStatus, ProspectedLead, RadarSearchFilters } from '../types/database';
import {
  buildWhatsAppUrl,
  formatCurrencyBRL,
  getScoreBreakdown,
  MRR_GOAL_BRL,
  PLAN_PRICE_BRL,
} from '../lib/utils';

const ALL_STATUSES: LeadStatus[] = ['new', 'contacted', 'trial', 'won', 'discarded'];

export const AdminRadarPage: React.FC = () => {
  const { profile, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const [leads, setLeads] = useState<ProspectedLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);

  // Filters RF10
  const [filters, setFilters] = useState<RadarSearchFilters>({
    niche: 'Clínica Odontológica',
    city_neighborhood: 'Campo Grande, Cariacica - ES',
    radius_km: 5,
    min_rating: 3.8,
    max_rating: 4.7,
    min_reviews: 15,
    only_unanswered: true,
    only_with_phone: true,
  });
  const [showAdvanced, setShowAdvanced] = useState(false);

  // CRM State RF13
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual Lead Modal (R$ 0 prospection)
  const [showManualModal, setShowManualModal] = useState(false);
  const [creatingManual, setCreatingManual] = useState(false);
  const [manualForm, setManualForm] = useState({
    business_name: '',
    niche: 'Clínica Odontológica',
    address: 'Serra - ES',
    phone: '',
    rating: '4.3',
    total_reviews: '45',
    has_unanswered_reviews: true,
    sample_reviewer_name: '',
    sample_unanswered_review: '',
    auto_generate_pitch: true,
  });

  // Pitch Modal RF12
  const [activeLead, setActiveLead] = useState<ProspectedLead | null>(null);
  const [pitchDraft, setPitchDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [generatingPitch, setGeneratingPitch] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState(false);

  useEffect(() => {
    if (!profile?.is_admin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchProspectedLeads(isDemoMode)
      .then(setLeads)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [profile?.is_admin, isDemoMode, showToast]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.business_name.toLowerCase().includes(q) ||
        (l.niche ?? '').toLowerCase().includes(q) ||
        (l.address ?? '').toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, searchQuery]);

  const wonCount = leads.filter((l) => l.status === 'won').length;
  const trialCount = leads.filter((l) => l.status === 'trial').length;
  const currentMrr = wonCount * PLAN_PRICE_BRL;
  const mrrProgress = Math.min(100, Math.round((currentMrr / MRR_GOAL_BRL) * 100));

  if (!profile?.is_admin) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-3 text-lg font-extrabold text-slate-900">Acesso Restrito (Admin)</h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          O Radar de Prospecção Local está disponível apenas para contas com{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">profiles.is_admin = true</code>.
        </p>
      </div>
    );
  }

  const handleRunRadar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!filters.niche.trim() || !filters.city_neighborhood.trim()) {
      showToast('Preencha o nicho e a cidade/bairro para iniciar a varredura.', 'error');
      return;
    }
    setScanning(true);
    try {
      const res = await runRadarSearch(filters, isDemoMode);
      setLeads(res.leads);
      showToast(
        `Varredura concluída! ${res.totalScanned} locais analisados e pontuados no Radar.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro na busca do Radar.', 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleCreateManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.business_name.trim()) {
      showToast('Informe o nome da empresa.', 'error');
      return;
    }
    setCreatingManual(true);
    try {
      const parsedRating = manualForm.rating ? Number(manualForm.rating.replace(',', '.')) : null;
      const created = await createManualLead(
        {
          business_name: manualForm.business_name,
          niche: manualForm.niche,
          address: manualForm.address,
          phone: manualForm.phone,
          rating: parsedRating && !Number.isNaN(parsedRating) ? parsedRating : null,
          total_reviews: Math.max(0, Number(manualForm.total_reviews) || 0),
          has_unanswered_reviews: manualForm.has_unanswered_reviews,
          sample_reviewer_name: manualForm.sample_reviewer_name,
          sample_unanswered_review: manualForm.sample_unanswered_review,
          auto_generate_pitch: manualForm.auto_generate_pitch,
        },
        isDemoMode
      );
      setLeads((prev) => [created, ...prev]);
      setShowManualModal(false);
      setManualForm((prev) => ({
        ...prev,
        business_name: '',
        phone: '',
        sample_reviewer_name: '',
        sample_unanswered_review: '',
      }));
      openLeadDrawer(created);
      showToast('Lead salvo e abordagem "Cavalo de Troia" pronta!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao cadastrar lead.', 'error');
    } finally {
      setCreatingManual(false);
    }
  };

  const openLeadDrawer = (lead: ProspectedLead) => {
    setActiveLead(lead);
    setPitchDraft(lead.generated_pitch ?? '');
    setNotesDraft(lead.notes ?? '');
    setCopiedPitch(false);
  };

  const handleRegeneratePitch = async () => {
    if (!activeLead) return;
    setGeneratingPitch(true);
    try {
      const updated = await generateLeadPitch(activeLead, isDemoMode);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setActiveLead(updated);
      setPitchDraft(updated.generated_pitch ?? '');
      showToast('Abordagem "Cavalo de Troia" gerada com IA!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao gerar abordagem.', 'error');
    } finally {
      setGeneratingPitch(false);
    }
  };

  const handleStatusChange = async (leadId: string, nextStatus: LeadStatus) => {
    try {
      const updated = await updateLead(leadId, { status: nextStatus }, isDemoMode);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      if (activeLead?.id === leadId) setActiveLead(updated);
      showToast(`Status alterado para ${LEAD_STATUS_META[nextStatus].label}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao alterar status.', 'error');
    }
  };

  const handleSaveNotesAndPitch = async () => {
    if (!activeLead) return;
    setSavingNotes(true);
    try {
      const updated = await updateLead(
        activeLead.id,
        { notes: notesDraft, generated_pitch: pitchDraft },
        isDemoMode
      );
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setActiveLead(updated);
      showToast('Anotações e abordagem salvas!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao salvar.', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleOpenWhatsApp = async (lead: ProspectedLead, text: string) => {
    const url = buildWhatsAppUrl(lead.phone, text);
    window.open(url, '_blank', 'noopener,noreferrer');
    if (lead.status === 'new') {
      await handleStatusChange(lead.id, 'contacted');
    }
  };

  const handleCopyPitch = async () => {
    try {
      await navigator.clipboard.writeText(pitchDraft);
      setCopiedPitch(true);
      showToast('Abordagem copiada para a área de transferência!');
      window.setTimeout(() => setCopiedPitch(false), 2000);
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const scoreBadgeClass = (score: number) => {
    if (score >= 80) return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (score >= 50) return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="space-y-6">
      {/* Header + MRR Goal Banner */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Radar className="h-3.5 w-3.5" />
            Painel Admin • Google Maps (Serper / Places)
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Radar de Prospecção Local
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Encontre comércios com avaliações sem resposta, pontue oportunidades e aborde via
            WhatsApp.
          </p>
        </div>

        {/* MRR Goal Card */}
        <div className="w-full rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-950 to-slate-900 p-4 text-white shadow-md lg:w-80">
          <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-200">
            <span className="inline-flex items-center gap-1">
              <Target className="h-3.5 w-3.5 text-emerald-400" />
              Meta MVP: {formatCurrencyBRL(MRR_GOAL_BRL)}+ MRR
            </span>
            <span>{mrrProgress}%</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <p className="text-xl font-extrabold text-emerald-400">
              {formatCurrencyBRL(currentMrr)}
              <span className="text-xs font-medium text-slate-300">/mês</span>
            </p>
            <span className="text-[11px] text-slate-300">
              {wonCount} ativos • {trialCount} em teste
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all"
              style={{ width: `${mrrProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Radar Search Form (RF10) */}
      <form
        onSubmit={handleRunRadar}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Nicho / Palavra-chave
            </label>
            <input
              type="text"
              required
              value={filters.niche}
              onChange={(e) => setFilters((f) => ({ ...f, niche: e.target.value }))}
              placeholder="Ex: Clínica Odontológica, Oficina..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-bold text-slate-700">Cidade / Bairro</label>
            <input
              type="text"
              required
              value={filters.city_neighborhood}
              onChange={(e) => setFilters((f) => ({ ...f, city_neighborhood: e.target.value }))}
              placeholder="Ex: Campo Grande, Cariacica - ES"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={scanning}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {scanning ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {scanning ? 'Buscando...' : 'Varrer'}
            </button>
          </div>
        </div>

        {/* Toggle Advanced Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={filters.only_unanswered}
                onChange={(e) => setFilters((f) => ({ ...f, only_unanswered: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Apenas sem resposta
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={filters.only_with_phone}
                onChange={(e) => setFilters((f) => ({ ...f, only_with_phone: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Apenas com telefone
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setManualForm((prev) => ({
                  ...prev,
                  niche: filters.niche || prev.niche,
                  address: filters.city_neighborhood || prev.address,
                }));
                setShowManualModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo Lead Manual (R$ 0)
            </button>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:underline"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showAdvanced ? 'Ocultar filtros numéricos' : 'Nota, raio e mín. avaliações'}
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Raio (km)</label>
              <input
                type="number"
                min={1}
                max={50}
                value={filters.radius_km}
                onChange={(e) => setFilters((f) => ({ ...f, radius_km: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Nota mín.</label>
              <input
                type="number"
                step="0.1"
                min={1}
                max={5}
                value={filters.min_rating}
                onChange={(e) => setFilters((f) => ({ ...f, min_rating: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Nota máx.</label>
              <input
                type="number"
                step="0.1"
                min={1}
                max={5}
                value={filters.max_rating}
                onChange={(e) => setFilters((f) => ({ ...f, max_rating: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Mín. avaliações
              </label>
              <input
                type="number"
                min={0}
                value={filters.min_reviews}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, min_reviews: Number(e.target.value) }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
          </div>
        )}
      </form>

      {/* Mini-CRM Controls (RF13) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Todos ({leads.length})
          </button>
          {ALL_STATUSES.map((st) => {
            const count = leads.filter((l) => l.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {LEAD_STATUS_META[st].label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar leads..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none sm:w-44"
          />
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-lg p-1.5 ${
                viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-500'
              }`}
              aria-label="Visualização em Lista"
            >
              <LayoutList className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`rounded-lg p-1.5 ${
                viewMode === 'kanban' ? 'bg-slate-900 text-white' : 'text-slate-500'
              }`}
              aria-label="Visualização Kanban"
            >
              <Columns3 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Leads View: List or Kanban */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-3">
          {filteredLeads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              Nenhum lead encontrado com os filtros atuais. Faça uma nova varredura acima!
            </div>
          ) : (
            filteredLeads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${scoreBadgeClass(
                          lead.opportunity_score
                        )}`}
                      >
                        {lead.opportunity_score} pts
                      </span>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {lead.business_name}
                      </h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          LEAD_STATUS_META[lead.status].badgeClass
                        }`}
                      >
                        {LEAD_STATUS_META[lead.status].label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {lead.rating?.toFixed(1) ?? '—'} ({lead.total_reviews} aval.)
                      </span>
                      {lead.unanswered_sample_count > 0 && (
                        <span className="font-semibold text-rose-600">
                          • {lead.unanswered_sample_count}/5 sem resposta
                        </span>
                      )}
                      {lead.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {lead.phone}
                        </span>
                      )}
                    </div>

                    {lead.address && (
                      <p className="flex items-center gap-1 text-[11px] text-slate-400">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {lead.address}
                      </p>
                    )}

                    {lead.sample_unanswered_review && (
                      <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs italic text-slate-600">
                        “{lead.sample_unanswered_review}” —{' '}
                        <span className="not-italic font-semibold">
                          {lead.sample_reviewer_name || 'Cliente Google'}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <select
                      value={lead.status}
                      onChange={(e) => handleStatusChange(lead.id, e.target.value as LeadStatus)}
                      aria-label={`Status de ${lead.business_name}`}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:border-indigo-500 focus:outline-none"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {LEAD_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openLeadDrawer(lead)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Cavalo de Troia
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Kanban View */
        <div className="flex gap-3 overflow-x-auto pb-3">
          {ALL_STATUSES.map((st) => {
            const colLeads = filteredLeads.filter((l) => l.status === st);
            const meta = LEAD_STATUS_META[st];
            return (
              <div
                key={st}
                className="w-72 shrink-0 rounded-2xl border border-slate-200 bg-slate-100/80 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {colLeads.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => openLeadDrawer(lead)}
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-indigo-400"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${scoreBadgeClass(
                            lead.opportunity_score
                          )}`}
                        >
                          {lead.opportunity_score} pts
                        </span>
                        <span className="text-[11px] font-bold text-amber-600">
                          ★ {lead.rating?.toFixed(1)} ({lead.total_reviews})
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-extrabold text-slate-900">
                        {lead.business_name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {lead.phone || 'Sem telefone'}
                      </p>
                      {lead.notes && (
                        <p className="mt-2 line-clamp-2 rounded-lg bg-slate-50 px-2 py-1 text-[11px] text-slate-600">
                          {lead.notes}
                        </p>
                      )}
                    </div>
                  ))}
                  {colLeads.length === 0 && (
                    <p className="py-6 text-center text-[11px] text-slate-400">Vazio</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Lead Modal */}
      {showManualModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShowManualModal(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Cadastrar Lead Manual do Google Maps
                </h2>
                <p className="text-xs text-slate-500">
                  Copie do Google Maps grátis — calculamos o Score e geramos o “Cavalo de Troia”
                  com IA na hora.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualLead} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nome da Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={manualForm.business_name}
                  onChange={(e) =>
                    setManualForm((f) => ({ ...f, business_name: e.target.value }))
                  }
                  placeholder="Ex: Clínica Odonto Sorriso"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Nicho</label>
                  <input
                    type="text"
                    value={manualForm.niche}
                    onChange={(e) => setManualForm((f) => ({ ...f, niche: e.target.value }))}
                    placeholder="Clínica Odontológica"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={manualForm.phone}
                    onChange={(e) => setManualForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="(27) 99999-9999"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Bairro / Endereço
                </label>
                <input
                  type="text"
                  value={manualForm.address}
                  onChange={(e) => setManualForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Laranjeiras, Serra - ES"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nota no Google
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={manualForm.rating}
                    onChange={(e) => setManualForm((f) => ({ ...f, rating: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Total de Avaliações
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={manualForm.total_reviews}
                    onChange={(e) =>
                      setManualForm((f) => ({ ...f, total_reviews: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nome de quem avaliou sem resposta (opcional)
                </label>
                <input
                  type="text"
                  value={manualForm.sample_reviewer_name}
                  onChange={(e) =>
                    setManualForm((f) => ({ ...f, sample_reviewer_name: e.target.value }))
                  }
                  placeholder="Ex: Juliana Mendes"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Cole 1 avaliação real sem resposta (opcional)
                </label>
                <textarea
                  rows={3}
                  value={manualForm.sample_unanswered_review}
                  onChange={(e) =>
                    setManualForm((f) => ({ ...f, sample_unanswered_review: e.target.value }))
                  }
                  placeholder="Cole o texto da avaliação do Google Maps para a IA criar a resposta personalizada..."
                  className="w-full resize-none rounded-xl border border-slate-200 p-3 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-2 rounded-xl bg-slate-50 p-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={manualForm.has_unanswered_reviews}
                    onChange={(e) =>
                      setManualForm((f) => ({
                        ...f,
                        has_unanswered_reviews: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Avaliações recentes sem resposta (+40 pts)
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={manualForm.auto_generate_pitch}
                    onChange={(e) =>
                      setManualForm((f) => ({ ...f, auto_generate_pitch: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Gerar abordagem “Cavalo de Troia” com IA Gemini automaticamente
                </label>
              </div>

              <button
                type="submit"
                disabled={creatingManual}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {creatingManual ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Salvando e gerando Cavalo de Troia...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Salvar Lead e Gerar Abordagem
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Trojan Horse Pitch & Score Breakdown Drawer/Modal (RF11 + RF12) */}
      {activeLead && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setActiveLead(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${scoreBadgeClass(
                      activeLead.opportunity_score
                    )}`}
                  >
                    Score: {activeLead.opportunity_score}/100
                  </span>
                  <span className="text-xs font-semibold text-slate-500">{activeLead.niche}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
                  {activeLead.business_name}
                </h2>
                <p className="text-xs text-slate-500">
                  {activeLead.address} {activeLead.phone ? `• ${activeLead.phone}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLead(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Fechar detalhes do lead"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5">
              {/* Lead Scoring Breakdown */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Detalhamento do Lead Score
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {getScoreBreakdown(activeLead).map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                        item.achieved
                          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-400'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-semibold">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            item.achieved ? 'text-emerald-600' : 'text-slate-300'
                          }`}
                        />
                        {item.label}
                      </span>
                      <span className="font-extrabold">+{item.points}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sample Unanswered Review */}
              {activeLead.sample_unanswered_review && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-xs font-bold text-amber-900">
                    Avaliação real sem resposta ({activeLead.sample_reviewer_name || 'Cliente'}):
                  </p>
                  <p className="mt-1 text-xs italic leading-relaxed text-amber-950">
                    “{activeLead.sample_unanswered_review}”
                  </p>
                </div>
              )}

              {/* Trojan Horse WhatsApp Message */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    Abordagem “Cavalo de Troia” (WhatsApp)
                  </label>
                  <button
                    type="button"
                    disabled={generatingPitch}
                    onClick={handleRegeneratePitch}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${generatingPitch ? 'animate-spin' : ''}`} />
                    {generatingPitch ? 'Gerando...' : 'Regerar com IA'}
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={pitchDraft}
                  onChange={(e) => setPitchDraft(e.target.value)}
                  placeholder="Clique em 'Regerar com IA' para criar a abordagem pronta..."
                  className="w-full rounded-2xl border border-slate-200 p-3.5 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenWhatsApp(activeLead, pitchDraft)}
                    disabled={!pitchDraft.trim()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:brightness-95 disabled:opacity-50"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Abrir no WhatsApp (marca como Abordado)
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPitch}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedPitch ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Status & Notes */}
              <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Etapa no Funil
                  </label>
                  <select
                    value={activeLead.status}
                    onChange={(e) =>
                      handleStatusChange(activeLead.id, e.target.value as LeadStatus)
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {LEAD_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 flex items-center gap-1 text-xs font-bold text-slate-700">
                    <StickyNote className="h-3.5 w-3.5 text-slate-400" />
                    Anotações do CRM
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Ex: Dono pediu retorno sexta-feira..."
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={handleSaveNotesAndPitch}
                      className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {savingNotes ? '...' : 'Salvar'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
