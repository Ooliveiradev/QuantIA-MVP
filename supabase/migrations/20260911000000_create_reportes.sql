-- Migration: 20260911000000_create_reportes.sql
-- Descrição: Criação da tabela reportes com suporte a Row Level Security (RLS) estrito,
--             contexto técnico automatizado e trava LGPD para plantas de clientes.
-- Contexto: Issue #64 (Botão de reportar problemas) e Epic #57 (#62 - RLS e integridade).

-- 1. Criação da tabela de reportes
CREATE TABLE IF NOT EXISTS public.reportes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tipo_problema TEXT NOT NULL CHECK (
    tipo_problema IN (
      'area_incorreta',
      'ambiente_faltando',
      'acabamento_errado',
      'erro_calculo',
      'falha_tecnica',
      'outro'
    )
  ),
  descricao TEXT NOT NULL CHECK (char_length(trim(descricao)) >= 5 AND char_length(descricao) <= 2000),
  inclui_planta BOOLEAN NOT NULL DEFAULT FALSE,
  consentimento_planta BOOLEAN NOT NULL DEFAULT FALSE,
  planta_url TEXT,
  planta_nome TEXT,
  contexto_tecnico JSONB,
  status TEXT NOT NULL DEFAULT 'aberto' CHECK (
    status IN ('aberto', 'em_analise', 'resolvido', 'descartado')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Trava estrita de integridade LGPD:
  -- É expressamente proibido registrar inclui_planta = TRUE sem consentimento explícito.
  CONSTRAINT check_consentimento_planta CHECK (NOT inclui_planta OR consentimento_planta)
);

-- 2. Índices para performance e consultas analíticas
CREATE INDEX IF NOT EXISTS idx_reportes_user_id ON public.reportes(user_id);
CREATE INDEX IF NOT EXISTS idx_reportes_tipo_problema ON public.reportes(tipo_problema);
CREATE INDEX IF NOT EXISTS idx_reportes_status ON public.reportes(status);
CREATE INDEX IF NOT EXISTS idx_reportes_created_at ON public.reportes(created_at DESC);

-- 3. Habilitação de Row Level Security (RLS)
ALTER TABLE public.reportes ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de Acesso (Policies)

-- POLÍTICA 1: Usuários autenticados podem inserir novos relatos vinculados à sua própria conta.
CREATE POLICY "usuarios_podem_inserir_proprio_reporte"
  ON public.reportes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
  );

-- POLÍTICA 2: Usuários anônimos / convidados podem criar relatos (user_id IS NULL)
CREATE POLICY "anonimos_podem_inserir_reporte_sem_usuario"
  ON public.reportes
  FOR INSERT
  TO anon
  WITH CHECK (
    user_id IS NULL
  );

-- POLÍTICA 3: Usuários comuns podem consultar e visualizar APENAS seus próprios relatos.
CREATE POLICY "usuarios_leem_apenas_proprios_reportes"
  ON public.reportes
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
  );

-- POLÍTICA 4: Administradores do sistema podem ler todos os relatos enviados.
CREATE POLICY "admins_leem_todos_os_reportes"
  ON public.reportes
  FOR SELECT
  TO authenticated
  USING (
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
    OR coalesce((auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean, false) = true
  );

-- POLÍTICA 5: Administradores do sistema podem atualizar status dos relatos.
CREATE POLICY "admins_atualizam_reportes"
  ON public.reportes
  FOR UPDATE
  TO authenticated
  USING (
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
    OR coalesce((auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean, false) = true
  )
  WITH CHECK (
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
    OR coalesce((auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean, false) = true
  );
