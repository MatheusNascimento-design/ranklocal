import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  QrCode,
  MessageSquareWarning,
  Radar,
  Settings,
  LogOut,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BILLING_CHECKOUT_URL } from '../lib/supabase';
import { daysUntil } from '../lib/utils';

export const AppLayout: React.FC = () => {
  const { business, profile, isDemoMode, signOut, resetDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    showToast('Você saiu da sua conta.', 'info');
    navigate('/login');
  };

  const handleResetDemo = () => {
    resetDemo();
    showToast('Dados do Modo Demo restaurados com sucesso!', 'info');
    navigate('/');
  };

  const navItems = [
    { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
    { to: '/gerador', label: 'Gerar IA', icon: Sparkles, end: false },
    { to: '/placa-qr', label: 'Placa QR', icon: QrCode, end: false },
    { to: '/feedbacks', label: 'Feedbacks', icon: MessageSquareWarning, end: false },
    { to: '/configuracoes', label: 'Perfil SEO', icon: Settings, end: false },
  ];

  const mobileTabs = [
    { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
    { to: '/gerador', label: 'Gerar IA', icon: Sparkles, end: false },
    { to: '/placa-qr', label: 'QR Code', icon: QrCode, end: false },
    { to: '/feedbacks', label: 'Feedbacks', icon: MessageSquareWarning, end: false },
    profile?.is_admin
      ? { to: '/admin/radar', label: 'Radar', icon: Radar, end: false }
      : { to: '/configuracoes', label: 'Perfil', icon: Settings, end: false },
  ];

  const trialDaysLeft = business ? daysUntil(business.trial_ends_at) : 14;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              Rank<span className="text-emerald-600">Local</span>
            </span>
            <p className="text-[11px] font-medium text-slate-500">SEO Local & Reputação</p>
          </div>
        </div>

        {business && (
          <div className="mx-3 mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
            <p className="truncate text-xs font-bold text-slate-900">{business.name}</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {business.city_neighborhood}
            </p>
            <Link
              to={`/a/${business.slug}`}
              target="_blank"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Abrir página /a/{business.slug}
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}

          {profile?.is_admin && (
            <div className="pt-4">
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Painel Admin
              </p>
              <NavLink
                to="/admin/radar"
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-indigo-50/60 hover:text-indigo-700'
                  }`
                }
              >
                <Radar className="h-4 w-4 shrink-0" />
                Radar de Prospecção
                <span className="ml-auto rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  ADMIN
                </span>
              </NavLink>
            </div>
          )}
        </nav>

        <div className="space-y-2 border-t border-slate-100 p-3">
          {business && business.subscription_status === 'trial' && (
            <a
              href={BILLING_CHECKOUT_URL}
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 p-3 text-white shadow-sm transition hover:brightness-105"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold opacity-90">
                <span>Período de Teste</span>
                <span>{trialDaysLeft}d restantes</span>
              </div>
              <p className="mt-1 text-xs font-bold">Assinar Plano Pro — R$ 59,90/mês</p>
            </a>
          )}

          {isDemoMode && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Modo Demo • Resetar dados
            </button>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sair da conta
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <MapPin className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <span className="text-sm font-extrabold tracking-tight text-slate-900">
              Rank<span className="text-emerald-600">Local</span>
            </span>
            {business && (
              <p className="max-w-[160px] truncate text-[11px] font-medium text-slate-500">
                {business.name}
              </p>
            )}
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          {isDemoMode && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
              <ShieldCheck className="h-3 w-3" />
              DEMO
            </span>
          )}
          <Link
            to="/configuracoes"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Perfil SEO e Configurações"
          >
            <Settings className="h-5 w-5" />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-screen pb-24 lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navegação principal"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition-colors ${
                    isActive ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-800'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`rounded-xl px-3 py-1 transition-colors ${
                        isActive ? 'bg-emerald-50' : ''
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
