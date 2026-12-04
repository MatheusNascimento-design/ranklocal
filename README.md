# RankLocal — Gestão de Reputação, SEO Local & Prospecção (MVP)

Plataforma web SaaS **mobile-first** desenvolvida com React + TypeScript + Vite + Tailwind CSS + Supabase (PostgreSQL, Auth, RLS, Edge Functions), Google Gemini (`gemini-2.5-flash`) e Google Places API (New).

## Módulos Implementados

1. **Autenticação & Onboarding (`/login`, `/onboarding`, `/configuracoes`)**:
   - Login/Cadastro por e-mail/senha, Magic Link (Supabase Auth) e **Modo Demo local** (1 clique, sem chaves).
   - Perfil SEO da empresa: Nome, Slug único, Nicho, Cidade/Bairro, até 5 palavras-chave estratégicas, Link direto de avaliação do Google e WhatsApp.
2. **Gerador de Respostas IA — SEO Local (`/gerador`)**:
   - Entrada de avaliação, nome do cliente, nota (1–5★) e tom de voz (`cordial`, `crise`, `vendedor`).
   - Edge Function `generate-review-reply` com cota suave de **150 gerações/mês** por empresa e histórico em `ai_responses`.
3. **Funil "Filtro de Estrelas" (`/a/:slug`) & Placa QR Code PDF (`/placa-qr`)**:
   - Rota pública ultrarrápida sem login via RPC segura (`get_public_business_by_slug` / `submit_qr_interaction`).
   - 4–5★ redireciona para o Google (`routed_to_google = true`); 1–3★ retém em formulário interno (`routed_to_google = false`).
   - Preview personalizável A5/A4 e exportação em PDF pronto para imprimir (`qrcode.react` + `html2canvas` + `jspdf`).
4. **Dashboard de Métricas (`/`) & Caixa de Feedbacks Privados (`/feedbacks`)**:
   - KPIs mensais + gestão de críticas retidas (`Pendente` / `Resolvido`) com botão direto **"Chamar no WhatsApp"**.
5. **Radar de Prospecção Local (`/admin/radar`)**:
   - Restrito a `profiles.is_admin = true` (no frontend, RLS e Edge Function).
   - Busca via Google Places API (New), Lead Scoring automático (0–100 pts), abordagem **"Cavalo de Troia"** via Gemini + Mini-CRM em Lista e Kanban com tracker da meta **R$ 500+ MRR**.

---

## Como Rodar Localmente (Modo Demo ou Supabase)

```bash
# 1. Instalar dependências (bun ou npm)
bun install

# 2. Iniciar servidor local
bun run dev
```

Abra `http://localhost:5173` e clique em **"Entrar no Modo Demo Instantâneo"** para testar todos os 5 módulos imediatamente.

---

## Configuração em Produção (Supabase + Vercel)

### 1. Variáveis de Ambiente Frontend (`.env`)
Copie `.env.example` para `.env`:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key
VITE_BILLING_CHECKOUT_URL=https://www.asaas.com/c/ranklocal-mensal
```

### 2. Banco de Dados, Triggers e RLS
Execute o arquivo `supabase/migrations/20261204000001_init_ranklocal.sql` no **SQL Editor** do Supabase (ou via `supabase db push`).

Para liberar o **Radar Admin (`/admin/radar`)** para sua conta:
```sql
UPDATE public.profiles
SET is_admin = TRUE
WHERE id = 'SEU-USER-UUID-AQUI';
```

### 3. Secrets e Deploy das Edge Functions
```bash
supabase secrets set GEMINI_API_KEY="sua-chave-gemini"
supabase secrets set GOOGLE_PLACES_API_KEY="sua-chave-google-places"

supabase functions deploy generate-review-reply
supabase functions deploy radar-search
```

> **Nota técnica sobre Google Places API (New):** O campo `ownerResponse` nas avaliações retornadas pela Places API pode variar conforme disponibilidade/versão da API. A função `radar-search` verifica `ownerResponse` quando presente e pontua os leads priorizando perfis com avaliações pendentes, mantendo o fluxo de validação e abordagem "Cavalo de Troia" 100% funcional.

### 4. Deploy na Vercel
O arquivo `vercel.json` já inclui o rewrite SPA para que rotas diretas como `/a/:slug` e `/admin/radar` funcionem sem 404.
