import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Sparkles,
  QrCode,
  Radar,
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Wand2,
  PlayCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

type AuthMode = 'login' | 'signup' | 'magic';

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [mode, setMode] = useState<AuthMode>(
    initialTab === 'signup' || initialTab === 'magic' ? initialTab : 'login'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [magicSent, setMagicSent] = useState(false);

  const {
    signInWithPassword,
    signUpWithPassword,
    signInWithMagicLink,
    enterDemoMode,
    isSupabaseReady,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithPassword(email, password);
        showToast('Bem-vindo de volta ao RankLocal!');
        navigate('/');
      } else if (mode === 'signup') {
        await signUpWithPassword(email, password, fullName);
        showToast('Conta criada! Verifique seu e-mail ou configure seu negócio.');
        navigate('/onboarding');
      } else {
        await signInWithMagicLink(email);
        setMagicSent(true);
        showToast('Magic Link enviado para o seu e-mail!');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro na autenticação.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    showToast('Modo Demo ativado! Todos os 5 módulos estão liberados.', 'success');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-emerald-50/70 via-slate-50 to-slate-100 px-4 py-8">
      <div className="mx-auto mb-4 w-full max-w-4xl">
        <Link
          to="/vendas"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para a página inicial
        </Link>
      </div>
      <div className="mx-auto grid w-full max-w-4xl items-center gap-8 lg:grid-cols-2">
        {/* Left Hero / Value Prop */}
        <div className="space-y-5 text-center lg:text-left">
          <div className="inline-flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
              <MapPin className="h-6 w-6" />
            </div>
            <div className="text-left">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Rank<span className="text-emerald-600">Local</span>
              </h1>
              <p className="text-xs font-semibold text-slate-500">
                Reputação, SEO Local & Prospecção
              </p>
            </div>
          </div>

          <h2 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
            Domine o Google Maps e transforme clientes satisfeitos em avaliações 5 estrelas.
          </h2>

          <p className="text-sm leading-relaxed text-slate-600">
            Responda avaliações com palavras-chave locais em 1 clique, filtre críticas no balcão
            com placa QR Code e prospecte novos comércios no piloto automático.
          </p>

          <div className="grid grid-cols-1 gap-2.5 text-left sm:grid-cols-3 lg:grid-cols-1">
            <div className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/80 p-3 shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Respostas IA para SEO Local</p>
                <p className="text-[11px] text-slate-500">
                  Gemini 2.5 Flash com palavras-chave do seu bairro.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/80 p-3 shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <QrCode className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Funil Filtro de Estrelas + PDF</p>
                <p className="text-[11px] text-slate-500">
                  4–5★ vão para o Google; 1–3★ ficam no privado.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/80 bg-white/80 p-3 shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                <Radar className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Radar de Prospecção Admin</p>
                <p className="text-[11px] text-slate-500">
                  Lead scoring automático + abordagem Cavalo de Troia.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-7">
          {/* Quick Demo Mode Banner */}
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
            <div className="flex items-start gap-3">
              <PlayCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="flex-1">
                <p className="text-xs font-bold text-emerald-950">
                  Quer testar tudo agora sem configurar chaves?
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-800">
                  O Modo Demo carrega uma clínica de exemplo, gerador IA, placa PDF, link público
                  e Radar Admin com dados persistidos localmente.
                </p>
                <button
                  type="button"
                  onClick={handleDemo}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
                >
                  Entrar no Modo Demo Instantâneo
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="relative mb-5 flex items-center justify-center">
            <div className="absolute inset-x-0 border-t border-slate-200" />
            <span className="relative bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {isSupabaseReady ? 'Ou acesse com Supabase Auth' : 'Supabase Auth (Configure .env)'}
            </span>
          </div>

          {/* Auth Tabs */}
          <div className="mb-5 grid grid-cols-3 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {(
              [
                ['login', 'Entrar'],
                ['signup', 'Criar conta'],
                ['magic', 'Magic Link'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  setMagicSent(false);
                }}
                className={`rounded-lg py-2 transition ${
                  mode === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {magicSent ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-2 text-sm font-bold text-emerald-950">Link enviado!</p>
              <p className="mt-1 text-xs text-emerald-800">
                Verifique sua caixa de entrada em <strong>{email}</strong> e clique no link mágico
                para acessar o RankLocal.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Seu nome completo
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex: Matheus Nascimento"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">E-mail</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@suaempresa.com.br"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              {mode !== 'magic' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Senha</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {mode === 'magic' && <Wand2 className="h-4 w-4" />}
                {submitting
                  ? 'Processando...'
                  : mode === 'login'
                    ? 'Entrar na plataforma'
                    : mode === 'signup'
                      ? 'Criar conta grátis (14 dias)'
                      : 'Enviar Magic Link'}
              </button>

              {!isSupabaseReady && (
                <p className="text-center text-[11px] text-slate-400">
                  Dica: configure <code className="font-mono">VITE_SUPABASE_URL</code> e{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> no arquivo{' '}
                  <code className="font-mono">.env</code> para conectar seu backend real.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
