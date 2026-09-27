# Acesso à beta — issues #153 e #155

## Modelo de acesso

A apresentação em `/` é pública. `/login` recebe e-mail e senha de uma conta
provisionada manualmente no Supabase Auth. `/app`, `/api/extract` e
`/api/reportes` exigem a identidade autorizada em `BETA_ALLOWED_USER_ID`.
Essa conta pode usar as funções da beta; não recebe privilégios administrativos
do Supabase. Não há cadastro, recuperação automática de senha ou painel de admin.

O servidor usa um cliente novo por operação, sem persistência de sessão. Confirma
o token com `auth.getUser(token)` e compara o ID retornado com o UUID configurado.
E-mail, campos enviados pelo browser, papel e `user_metadata` não autorizam acesso.
Sem configuração válida, a aplicação nega acesso (503) em qualquer ambiente.
Sem sessão: 401. Sessão válida de outra conta: 403. Login usa erro genérico para
não distinguir senha incorreta de conta sem convite.

## Sessão, expiração e renovação

O access token fica somente em cookie HttpOnly, SameSite=Lax e Path=/.
Em produção usa Secure e nome `__Host-quantia-session`, sem Domain.
Não há token em localStorage, respostas JSON, logs nem variáveis públicas.

A duração segue `expires_at` retornado pelo provedor (configurar JWT expiry no
Supabase Auth, recomendado até uma hora). Esta beta não mantém refresh tokens:
**renovação exige novo login**, sem extensão silenciosa. O refresh token retornado
pelo provedor é descartado. As páginas protegidas e cada operação de API validam
a identidade novamente; a tela verifica expiração a cada minuto enquanto visível,
ao receber foco e ao retornar do cache de navegação. Falha de rede não é tratada
como expiração, mas nenhuma API processa dados sem conseguir validar a sessão.

Logout usa POST da mesma origem, tenta revogar a sessão no provedor e sempre
remove o cookie local. JWTs já emitidos podem continuar válidos até expirar;
não prometemos revogação criptográfica imediata. Remover o UUID da allowlist
interrompe a autorização no próximo pedido, mesmo com JWT ainda válido.
Referências: [getUser](https://supabase.com/docs/reference/javascript/auth-getuser)
e [saída](https://supabase.com/docs/guides/auth/signout).

Login e logout recusam Origin ausente ou divergente, além de pedidos cross-site.
O login tem limite de 10 tentativas por IP em 15 minutos e corpo real limitado a
8 KiB. Extração e reportes mantêm limites por IP e acrescentam 10 operações por
identidade/tipo em 10 minutos. Os contadores são por processo: configurar limites
na borda/WAF para múltiplas instâncias e sobrescrever cabeçalhos de IP no proxy.
Redirecionamentos de login são fixos para `/app`; parâmetros externos são ignorados.

## Dados locais e reportes

Antes de entrar, ao sair ou ao detectar sessão expirada, a interface remove somente:

- `quantia_historico_projetos_v1`;
- `quantia_user_presets`;
- `quantia_active_scope_id`.

A interface avisa antes da ação. Exporte dados que precisar guardar. Abas abertas
recebem o evento de saída; navegação completa descarta resultados e caches em
memória. A limpeza depende de executar código no navegador, não acontece com ele
fechado. Storage bloqueado gera instrução explícita de limpeza manual e impede
abrir uma nova sessão sobre dados anteriores.

Reportes exigem a mesma conta, gravam o ID verificado e retornam sucesso somente
após persistência. Anexos de PDF ficam desativados nesta beta, pois o fluxo não
armazenava o arquivo. O relato aceita descrição e contexto técnico; não inserir
dados pessoais. Ausência da service role ou erro do banco retorna 503, sem expor
diagnósticos ou simular sucesso.

A migração `20260927000000_restrict_beta_reportes.sql` revoga acesso direto à
tabela para `anon`, `authenticated` e `PUBLIC` e remove as políticas antigas,
incluindo a que aceitava `user_metadata.is_admin`. Apenas o servidor autorizado
persiste usando service role. Os dados existentes são preservados.

## Provisionamento e ativação

1. Aplicar as migrações, incluindo a restrição de reportes, no ambiente escolhido.
2. Desativar novos cadastros públicos no Supabase Auth.
3. Criar manualmente a conta convidada e entregar a senha por canal privado.
4. Configurar URL/chave pública do Supabase, `BETA_ALLOWED_USER_ID` com o UUID
   exato da conta, `SUPABASE_SERVICE_ROLE_KEY` para reportes e `GEMINI_API_KEY`
   para extração. Nunca colocar esses valores em código, capturas ou commits.
5. Configurar `APP_ORIGIN` para a origem HTTPS exata; configurar duração de JWT,
   limites de borda e cabeçalhos confiáveis de IP.
6. Publicar somente após verificar no ambiente: visitante não abre workspace
   nem processa APIs; conta permitida entra; outra conta é recusada; reporte
   persiste; expiração e logout funcionam; PostgREST não aceita reportes diretos.

Esta implementação não provisiona conta, não aplica migrações remotas e não
publica o site. Esses passos dependem do ambiente e identidade definidos pelo
responsável. A issue #60 permanece aberta para acesso multiusuário.

## Verificação reproduzível

`npm test` inclui autenticação, cookies, CSRF, expiração, rate limits, falhas
fechadas, storage bloqueado, persistência e migração executada em PostgreSQL
embutido (PGlite). Não usa banco remoto.

`npm run test:e2e` inicia um provedor Auth sintético em loopback e usa o login
real da aplicação. Não existe flag de bypass no código do produto. Testa anônimo,
conta permitida/negada, cookie forjado, saída em duas abas e retorno após expiração.
Os cenários antigos do app usam o mesmo login. Portas podem ser definidas com
`E2E_PORT` e `E2E_AUTH_PORT`; os servidores de teste não reutilizam processos
existentes. Credenciais sintéticas existem somente em `e2e/`.
