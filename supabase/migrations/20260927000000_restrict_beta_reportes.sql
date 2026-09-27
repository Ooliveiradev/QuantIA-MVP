-- Beta #153: reportes somente através da API autorizada no servidor.
-- Fecha o caminho direto pelo PostgREST com a chave pública e remove
-- privilégios baseados em user_metadata, que o próprio usuário pode editar.
-- Não apaga relatos existentes nem concede permissões à conta convidada.
BEGIN;

DROP POLICY IF EXISTS "anonimos_podem_inserir_reporte_sem_usuario" ON public.reportes;
DROP POLICY IF EXISTS "usuarios_podem_inserir_proprio_reporte" ON public.reportes;
DROP POLICY IF EXISTS "usuarios_leem_apenas_proprios_reportes" ON public.reportes;
DROP POLICY IF EXISTS "admins_leem_todos_os_reportes" ON public.reportes;
DROP POLICY IF EXISTS "admins_atualizam_reportes" ON public.reportes;

REVOKE ALL ON TABLE public.reportes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.reportes TO service_role;
ALTER TABLE public.reportes ENABLE ROW LEVEL SECURITY;

COMMIT;
