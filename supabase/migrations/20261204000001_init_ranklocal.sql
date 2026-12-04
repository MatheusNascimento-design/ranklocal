-- ============================================================================
-- RankLocal MVP — Schema Inicial, Triggers, Funções RPC Públicas e RLS
-- Data: 2026-12-04
-- ============================================================================

-- 1. Perfis de Usuário (Controle de Admin)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger para criar profile automaticamente no signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 2. Empresas (Tenants)
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  niche TEXT NOT NULL,
  city_neighborhood TEXT NOT NULL,
  keywords TEXT[] NOT NULL DEFAULT '{}',
  google_review_url TEXT NOT NULL,
  contact_whatsapp TEXT,
  subscription_status TEXT NOT NULL DEFAULT 'trial'
    CHECK (subscription_status IN ('trial', 'active', 'past_due')),
  trial_ends_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT businesses_keywords_max_5 CHECK (cardinality(keywords) <= 5)
);

CREATE INDEX IF NOT EXISTS idx_businesses_owner ON public.businesses (owner_id);
CREATE INDEX IF NOT EXISTS idx_businesses_slug ON public.businesses (slug);

-- 3. Histórico de Respostas Geradas por IA
CREATE TABLE IF NOT EXISTS public.ai_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE NOT NULL,
  reviewer_name TEXT,
  rating INT CHECK (rating >= 1 AND rating <= 5),
  original_review TEXT NOT NULL,
  generated_reply TEXT NOT NULL,
  tone TEXT NOT NULL CHECK (tone IN ('cordial', 'crise', 'vendedor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_responses_business_created
  ON public.ai_responses (business_id, created_at DESC);

-- 4. Interações do QR Code e Feedbacks Privados
CREATE TABLE IF NOT EXISTS public.qr_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE NOT NULL,
  selected_rating INT NOT NULL CHECK (selected_rating >= 1 AND selected_rating <= 5),
  routed_to_google BOOLEAN NOT NULL,
  customer_name TEXT,
  customer_phone TEXT,
  private_feedback TEXT,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qr_interactions_business_created
  ON public.qr_interactions (business_id, created_at DESC);

-- 5. Radar de Prospecção Local (Admin CRM)
CREATE TABLE IF NOT EXISTS public.prospected_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_place_id TEXT UNIQUE NOT NULL,
  business_name TEXT NOT NULL,
  niche TEXT,
  address TEXT,
  phone TEXT,
  rating NUMERIC(2,1),
  total_reviews INT NOT NULL DEFAULT 0,
  unanswered_sample_count INT NOT NULL DEFAULT 0,
  opportunity_score INT NOT NULL DEFAULT 0,
  sample_unanswered_review TEXT,
  sample_reviewer_name TEXT,
  generated_pitch TEXT,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'trial', 'won', 'discarded')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_score_status
  ON public.prospected_leads (status, opportunity_score DESC);

-- Trigger para atualizar updated_at em prospected_leads
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prospected_leads_updated_at ON public.prospected_leads;
CREATE TRIGGER trg_prospected_leads_updated_at
  BEFORE UPDATE ON public.prospected_leads
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- ============================================================================
-- Helper de autorização Admin (evita recursão em RLS)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_admin = TRUE
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- ============================================================================
-- Funções RPC públicas seguras para a página /a/:slug (Filtro de Estrelas)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_public_business_by_slug(p_slug TEXT)
RETURNS TABLE (
  id UUID,
  name TEXT,
  slug TEXT,
  niche TEXT,
  city_neighborhood TEXT,
  google_review_url TEXT
) AS $$
  SELECT b.id, b.name, b.slug, b.niche, b.city_neighborhood, b.google_review_url
  FROM public.businesses b
  WHERE b.slug = LOWER(TRIM(p_slug))
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.submit_qr_interaction(
  p_slug TEXT,
  p_selected_rating INT,
  p_customer_name TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL,
  p_private_feedback TEXT DEFAULT NULL
)
RETURNS TABLE (
  interaction_id UUID,
  routed_to_google BOOLEAN,
  google_review_url TEXT
) AS $$
DECLARE
  v_business RECORD;
  v_routed BOOLEAN;
  v_id UUID;
BEGIN
  IF p_selected_rating < 1 OR p_selected_rating > 5 THEN
    RAISE EXCEPTION 'Nota inválida. Escolha entre 1 e 5 estrelas.';
  END IF;

  SELECT b.id, b.google_review_url
    INTO v_business
  FROM public.businesses b
  WHERE b.slug = LOWER(TRIM(p_slug))
  LIMIT 1;

  IF v_business.id IS NULL THEN
    RAISE EXCEPTION 'Empresa não encontrada para este link.';
  END IF;

  v_routed := p_selected_rating >= 4;

  INSERT INTO public.qr_interactions (
    business_id,
    selected_rating,
    routed_to_google,
    customer_name,
    customer_phone,
    private_feedback
  )
  VALUES (
    v_business.id,
    p_selected_rating,
    v_routed,
    NULLIF(TRIM(COALESCE(p_customer_name, '')), ''),
    NULLIF(TRIM(COALESCE(p_customer_phone, '')), ''),
    NULLIF(TRIM(COALESCE(p_private_feedback, '')), '')
  )
  RETURNING id INTO v_id;

  RETURN QUERY SELECT v_id, v_routed, v_business.google_review_url;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_public_business_by_slug(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_qr_interaction(TEXT, INT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- Row Level Security (RNF02)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospected_leads ENABLE ROW LEVEL SECURITY;

-- Profiles: usuário vê e atualiza apenas o próprio perfil (sem poder promover-se a admin)
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND is_admin = (SELECT p.is_admin FROM public.profiles p WHERE p.id = auth.uid())
  );

-- Businesses: apenas o dono acessa/edita sua empresa
DROP POLICY IF EXISTS "businesses_owner_all" ON public.businesses;
CREATE POLICY "businesses_owner_all" ON public.businesses
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- AI Responses: apenas o dono da empresa acessa/insere/remove seu histórico
DROP POLICY IF EXISTS "ai_responses_owner_select" ON public.ai_responses;
CREATE POLICY "ai_responses_owner_select" ON public.ai_responses
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = ai_responses.business_id AND b.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ai_responses_owner_insert" ON public.ai_responses;
CREATE POLICY "ai_responses_owner_insert" ON public.ai_responses
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = ai_responses.business_id AND b.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ai_responses_owner_delete" ON public.ai_responses;
CREATE POLICY "ai_responses_owner_delete" ON public.ai_responses
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = ai_responses.business_id AND b.owner_id = auth.uid()
    )
  );

-- QR Interactions: dono lê e marca feedbacks como resolvidos (inserção pública via RPC segura)
DROP POLICY IF EXISTS "qr_interactions_owner_select" ON public.qr_interactions;
CREATE POLICY "qr_interactions_owner_select" ON public.qr_interactions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = qr_interactions.business_id AND b.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "qr_interactions_owner_update" ON public.qr_interactions;
CREATE POLICY "qr_interactions_owner_update" ON public.qr_interactions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = qr_interactions.business_id AND b.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = qr_interactions.business_id AND b.owner_id = auth.uid()
    )
  );

-- Prospected Leads: acesso estritamente restrito a is_admin = true
DROP POLICY IF EXISTS "prospected_leads_admin_only" ON public.prospected_leads;
CREATE POLICY "prospected_leads_admin_only" ON public.prospected_leads
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
