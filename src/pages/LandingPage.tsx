import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Sparkles,
  QrCode,
  ShieldCheck,
  Star,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  TrendingUp,
  Printer,
  Clock,
  ChevronDown,
  XCircle,
  Smartphone,
  ExternalLink,
  Award,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BILLING_CHECKOUT_URL } from '../lib/supabase';

const NICHES = [
  'Clínicas Odontológicas',
  'Clínicas Médicas & Estéticas',
  'Oficinas Mecânicas',
  'Barbearias & Salões',
  'Pet Shops & Veterinárias',
  'Restaurantes & Cafés',
  'Academias & Studios',
  'Lojas & Comércio Local',
];

const FAQ_ITEMS = [
  {
    q: 'Preciso passar a senha do meu Google Meu Negócio?',
    a: 'Não! Você só cola o link público de avaliação da sua empresa (aquele de pedir avaliações no Google). Nunca pedimos acesso ou senha da sua conta Google.',
  },
  {
    q: 'Preciso de designer ou gráfica cara para fazer a placa do QR Code?',
    a: 'Não. O próprio RankLocal monta a arte personalizada com o nome da sua empresa, sua cor e seu QR Code exclusivo, pronta para baixar em PDF (A5 para balcão ou A4 para parede) e imprimir em qualquer impressora ou gráfica rápida.',
  },
  {
    q: 'Como funciona o Filtro de Estrelas na prática?',
    a: 'O cliente aponta a câmera do celular para a placa no balcão e escolhe de 1 a 5 estrelas. Quem escolhe 4 ou 5 estrelas é levado direto para avaliar sua empresa no Google. Quem escolhe de 1 a 3 estrelas abre um formulário privado que cai no seu painel para você resolver no WhatsApp antes de virar uma crítica pública.',
  },
  {
    q: 'Por que responder avaliações com IA ajuda a subir no Google Maps?',
    a: 'O algoritmo local do Google analisa frequência de respostas e palavras-chave ligadas ao seu serviço e bairro. Em vez de responder "Obrigado!", nossa IA inclui naturalmente seu nicho, bairro e serviços — aumentando sua relevância nas buscas locais.',
  },
  {
    q: 'Tem fidelidade ou multa de cancelamento?',
    a: 'Nenhuma! Você testa por 14 dias grátis. Se gostar, o plano custa apenas R$ 59,90/mês via PIX recorrente ou cartão, e você pode cancelar quando quiser.',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [simRating, setSimRating] = useState<number>(5);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Rank<span className="text-emerald-600">Local</span>
              </span>
              <p className="hidden text-[10px] font-semibold text-slate-500 sm:block">
                Reputação & SEO Local
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a href="#como-funciona" className="transition hover:text-emerald-700">
              Como funciona
            </a>
            <a href="#recursos" className="transition hover:text-emerald-700">
              Recursos
            </a>
            <a href="#preco" className="transition hover:text-emerald-700">
              Preço
            </a>
            <a href="#faq" className="transition hover:text-emerald-700">
              Dúvidas
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 sm:text-sm"
              >
                Ir para o Painel
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
                >
                  Entrar
                </Link>
                <Link
                  to="/login?tab=signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 sm:px-4 sm:text-sm"
                >
                  Testar 14 dias grátis
                  <ArrowRight className="hidden h-4 w-4 sm:inline" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white pb-16 pt-10 sm:pb-24 sm:pt-16">
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="pointer-events-none absolute left-0 top-32 h-72 w-72 rounded-full bg-amber-200/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          {/* Hero Copy */}
          <div className="space-y-6 text-center lg:col-span-7 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              Feito para negócios locais dominarem o Google Maps
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
              Conquiste mais avaliações{' '}
              <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                5 estrelas
              </span>{' '}
              e apareça no topo do Google da sua cidade.
            </h1>

            <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-600 lg:mx-0 sm:text-lg">
              Responda cada cliente em <strong>1 clique com IA de SEO Local</strong> e coloque uma{' '}
              <strong>placa QR Code inteligente</strong> no balcão que leva elogios direto para o
              Google e retém críticas no privado.
            </p>

            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                to="/login?tab=signup"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 active:scale-[0.99] sm:w-auto sm:text-base"
              >
                Começar 14 Dias Grátis
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href="#como-funciona"
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:w-auto sm:text-base"
              >
                Ver como funciona
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs font-semibold text-slate-500 lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Sem cartão para testar
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Pronto em 2 minutos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Apenas R$ 59,90/mês depois
              </span>
            </div>
          </div>

          {/* Interactive Hero Demo Simulator */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-200/80 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      Teste o Filtro de Estrelas agora
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Clique nas estrelas abaixo e veja a mágica
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  INTERATIVO
                </span>
              </div>

              <div className="mt-5 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Sua Empresa no Balcão
                </p>
                <p className="mt-1 text-base font-extrabold text-slate-900">
                  Como foi sua experiência hoje?
                </p>

                <div className="mt-4 flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSimRating(star)}
                      className="rounded-xl p-1.5 transition-transform hover:scale-110 active:scale-95 focus:outline-none"
                      aria-label={`Simular ${star} estrelas`}
                    >
                      <Star
                        className={`h-9 w-9 transition-colors ${
                          star <= simRating
                            ? 'fill-amber-400 text-amber-400 drop-shadow-sm'
                            : 'text-slate-200'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Result Preview */}
              {simRating >= 4 ? (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-emerald-950">
                        {simRating} estrelas → Enviado direto ao Google!
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                        Cliente satisfeito vai automaticamente para o link de avaliação do seu
                        Google Maps. Sua nota sobe e você ganha mais clientes orgânicos.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-amber-950">
                        {simRating} {simRating === 1 ? 'estrela' : 'estrelas'} → Crítica retida no
                        privado!
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-900">
                        Abre um formulário interno acolhedor. O relato cai na sua caixa privada com
                        botão <strong>WhatsApp 1-clique</strong> para você resolver sem manchar sua
                        nota pública!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Mini AI SEO Preview */}
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    Resposta IA com SEO Local (3 segundos)
                  </span>
                  <span className="text-slate-400">1 clique</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  “Olá, Camila! Muito obrigado pelo carinho na{' '}
                  <strong className="text-emerald-700">Clínica Sorriso</strong>! Ficamos felizes que
                  gostou do seu <strong className="text-emerald-700">clareamento dental</strong> em{' '}
                  <strong className="text-emerald-700">Laranjeiras, Serra-ES</strong>...”
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Niches Bar */}
      <section className="border-y border-slate-100 bg-slate-50/70 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Ideal para negócios locais que querem liderar as buscas da região
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {NICHES.map((niche) => (
              <span
                key={niche}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
              >
                {niche}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Before vs After Section */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              Por que você perde clientes todos os dias?
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              No Google Maps, quem tem nota melhor e perfil ativo leva o cliente.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Antes de chamar no WhatsApp ou ir até sua porta, o cliente compara sua nota e suas
              respostas com o concorrente da mesma rua.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Without */}
            <div className="rounded-3xl border border-rose-200/80 bg-rose-50/40 p-6 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                <XCircle className="h-4 w-4" />
                Sem o RankLocal
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                Reputação no piloto automático (contra você)
              </h3>
              <ul className="mt-5 space-y-3.5 text-sm text-slate-700">
                {[
                  'Clientes satisfeitos vão embora e nunca lembram de deixar 5 estrelas no Google.',
                  'Quando 1 cliente fica insatisfeito, ele vai direto dar 1 estrela e derruba sua média.',
                  'Avaliações ficam semanas sem resposta — ou recebem um "Obrigado!" seco que não ajuda no SEO.',
                  'Concorrentes piores que você aparecem acima no mapa só porque respondem com palavras-chave.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* With */}
            <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white p-6 shadow-lg shadow-emerald-100/60 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="h-4 w-4" />
                Com o RankLocal
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                Máquina previsível de 5 estrelas e SEO Local
              </h3>
              <ul className="mt-5 space-y-3.5 text-sm text-slate-700">
                {[
                  'Placa QR Code elegante no balcão convida cada cliente satisfeito a avaliar em 15 segundos.',
                  'Filtro inteligente direciona notas 4–5★ para o Google e retém notas 1–3★ no seu painel privado.',
                  'IA gera respostas humanas, personalizadas e ricas em palavras-chave do seu bairro em 3 segundos.',
                  'Você resolve qualquer problema no privado via WhatsApp e ainda reconquista o cliente.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How it works (3 steps) */}
      <section id="como-funciona" className="border-y border-slate-100 bg-slate-50 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              Simples de verdade
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Funcionando na sua empresa em menos de 5 minutos
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Cadastre seu Perfil SEO',
                desc: 'Informe o nome do negócio, bairro/cidade, até 5 palavras-chave estratégicas (seus serviços principais) e o link de avaliação do Google.',
                icon: MapPin,
              },
              {
                step: '02',
                title: 'Imprima sua Placa QR Code',
                desc: 'Escolha A5 (balcão) ou A4 (parede), baixe o PDF em alta resolução pronto para imprimir e deixe visível no caixa ou recepção.',
                icon: Printer,
              },
              {
                step: '03',
                title: 'Responda em 1 Clique & Cresça',
                desc: 'Sempre que chegar avaliação, cole na IA, escolha o tom (Cordial, Crise ou Vendedor Sutil), copie e publique no Google Maps.',
                icon: Sparkles,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-3xl font-extrabold text-slate-100">{item.step}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="recursos" className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              Tudo em um só lugar
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Ferramentas feitas para economizar seu tempo e multiplicar clientes
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Sparkles,
                color: 'bg-emerald-50 text-emerald-700',
                title: 'IA Especialista em SEO Local',
                desc: '3 tons de voz (Cordial, Contorno de Crise e Vendedor Sutil) que inserem naturalmente seus serviços e bairro.',
              },
              {
                icon: QrCode,
                color: 'bg-amber-50 text-amber-700',
                title: 'Placa PDF Pronta (A5 / A4)',
                desc: 'Personalize cores e chamada de ação e baixe o PDF pronto para colocar no acrílico do balcão.',
              },
              {
                icon: MessageCircle,
                color: 'bg-sky-50 text-sky-700',
                title: 'Caixa Privada + WhatsApp',
                desc: 'Críticas de 1–3★ ficam salvas com status Pendente/Resolvido e botão para chamar o cliente no WhatsApp em 1 toque.',
              },
              {
                icon: Award,
                color: 'bg-indigo-50 text-indigo-700',
                title: 'Painel Mobile-First',
                desc: 'Acompanhe quantos clientes escanearam o QR, foram pro Google ou foram retidos — tudo direto pelo celular.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300"
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${feat.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="preco" className="border-y border-slate-100 bg-slate-50 py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              Preço Transparente
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Menos de R$ 2,00 por dia para blindar sua reputação
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Um único cliente novo vindo do Google Maps já paga o ano inteiro do RankLocal.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-lg overflow-hidden rounded-3xl border-2 border-emerald-500 bg-white shadow-2xl shadow-emerald-900/10">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-5 text-center text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                <Clock className="h-3.5 w-3.5" />
                14 dias grátis • Sem fidelidade
              </span>
              <h3 className="mt-3 text-xl font-extrabold">Plano RankLocal Pro</h3>
              <div className="mt-2 flex items-baseline justify-center gap-1">
                <span className="text-sm font-bold opacity-85">R$</span>
                <span className="text-5xl font-extrabold tracking-tight">59,90</span>
                <span className="text-sm font-semibold opacity-85">/mês</span>
              </div>
              <p className="mt-1 text-xs text-emerald-100">
                PIX recorrente ou Cartão de Crédito
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <ul className="space-y-3 text-sm font-medium text-slate-700">
                {[
                  'Até 150 respostas otimizadas com IA (SEO Local) por mês',
                  'Página exclusiva do Filtro de Estrelas (/a/sua-empresa)',
                  'Gerador ilimitado de Placas QR Code em PDF (A5 e A4)',
                  'Caixa privada de feedbacks (1–3★) com botão WhatsApp',
                  'Dashboard mensal completo no celular e no computador',
                  'Suporte direto no WhatsApp para configurar sua conta',
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <Link
                to="/login?tab=signup"
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 sm:text-base"
              >
                Começar Meus 14 Dias Grátis
                <ArrowRight className="h-5 w-5" />
              </Link>

              <a
                href={BILLING_CHECKOUT_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-700"
              >
                Prefere assinar agora direto? Acessar checkout
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              Dúvidas Frequentes
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Tudo o que você precisa saber antes de começar
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-extrabold text-slate-900 hover:bg-slate-50"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180 text-emerald-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 px-6 py-12 text-center text-white shadow-2xl sm:px-12 sm:py-16">
          <h2 className="mx-auto max-w-2xl text-2xl font-extrabold leading-tight sm:text-4xl">
            Enquanto você lê isso, clientes da sua cidade estão pesquisando no Google Maps.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-emerald-100/90 sm:text-base">
            Teste o RankLocal grátis por 14 dias, imprima sua placa hoje e comece a transformar
            clientes satisfeitos em avaliações 5 estrelas.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/login?tab=signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-7 py-4 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-emerald-400 sm:w-auto sm:text-base"
            >
              Criar Minha Conta Grátis Agora
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <MapPin className="h-4 w-4" />
            </div>
            <span className="font-extrabold text-slate-800">RankLocal</span>
            <span>• Reputação & SEO Local</span>
          </div>
          <div className="flex items-center gap-5 font-semibold">
            <a href="#como-funciona" className="hover:text-slate-800">
              Como funciona
            </a>
            <a href="#preco" className="hover:text-slate-800">
              Preço
            </a>
            <Link to="/login" className="hover:text-slate-800">
              Entrar
            </Link>
          </div>
          <p>© {new Date().getFullYear()} RankLocal. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
};
