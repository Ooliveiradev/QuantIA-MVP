# Preview compartilhável e autorização — issue #169

## Decisão do responsável

Em 29/09/2026, o responsável escolheu manter a proteção da Vercel e usar um
link compartilhável aprovado. Diante do aviso de limite de um link no plano
Hobby, escolheu preservar o link existente. Nenhum link foi revogado e a
proteção não foi desativada.

O link com parâmetro de acesso deve permanecer fora do repositório e da issue.
O endereço sem esse parâmetro identifica o deployment, mas não concede acesso
a visitantes externos.

## Evidências remotas

| Deployment                                                  | SHA                                        | Verificação                                                                                                                                                          |
| ----------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `https://quant-mre25d4za-ooliveiradevs-projects.vercel.app` | `85e9fa7816d683919bea1cf730e006a6506f3185` | Preview original. Com acesso Vercel do navegador, landing renderiza e `/app` redireciona a `/login`; formulário desabilitado com aviso de indisponibilidade da beta. |
| `https://quant-f2lmicosd-ooliveiradevs-projects.vercel.app` | `b5ae20903657179ee80bef0be46ba75af5bb4620` | Preview da auditoria. Requisição HTTP anônima à raiz retorna 302.                                                                                                    |

Nos dois deployments, as opções de compartilhamento consultadas não mostram
acesso para qualquer pessoa com o link. O painel do projeto mantém
**Vercel Authentication / Standard Protection** habilitado. O aviso ao tentar
habilitar um novo link informa que a confirmação revogaria links existentes;
a operação foi cancelada.

O inventário inicial de variáveis da Vercel mostrou estas variáveis
exclusivamente em **Production**:

- `FIREBASE_BETA_ALLOWED_UID`
- `FIREBASE_SERVICE_ACCOUNT_JSON`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`

Inicialmente, `APP_ORIGIN` estava associada a Production e Preview; seu valor
não foi revelado.

Sem UID autorizado configurado, `verifyBetaToken` retorna 503 antes da
verificação de sessão. Portanto, o formulário desabilitado não comprova o
aceite de 401/403 e não permite validar a conta convidada nesse deployment.

## Correção aplicada na Vercel

O responsável autorizou usar o projeto Firebase e a conta beta atuais no
Preview. As quatro variáveis necessárias ao login (`FIREBASE_BETA_ALLOWED_UID`,
`FIREBASE_SERVICE_ACCOUNT_JSON`, `NEXT_PUBLIC_FIREBASE_API_KEY` e
`NEXT_PUBLIC_FIREBASE_APP_ID`) passaram a abranger Production e Preview,
preservando seus valores. Analytics permaneceu somente em Production.

`APP_ORIGIN` foi restringida a Production. No Preview, o código existente usa
`new URL(request.url).origin`, exige `Origin` correspondente e recusa
`Sec-Fetch-Site: cross-site`. Assim, cada URL de preview usa sua própria origem;
a comparação com uma origem fixa de produção não bloqueia login e logout.

Novo deployment, concluído como **Ready** em 29/09/2026:

- URL: `https://quant-e9a5e8azz-ooliveiradevs-projects.vercel.app`
- ID: `dpl_C6ZsJLRi9fTDmNsuhycgyFJWEogc`
- SHA: `b5ae20903657179ee80bef0be46ba75af5bb4620`
- Ambiente: Preview; build sem reutilizar cache, duração 44 segundos.

No navegador com acesso Vercel, a landing renderiza e `/app` redireciona a
`/login`, agora com formulário habilitado e sem aviso de indisponibilidade.
Isso ainda não comprova o fluxo autenticado nem acesso por link externo.

Validação local: 35 testes aprovados em dois arquivos, executando
`npm test -- src/lib/auth/auth.test.ts src/lib/security/request-guard.test.ts src/lib/security/reporte-guard.test.ts`.
O primeiro ensaio foi impedido por `spawn EPERM` do sandbox; a execução com
permissão elevada passou. Não houve alteração no código da aplicação.

## Pendências para concluir o aceite

1. Identificar o link compartilhável existente e o deployment ao qual se aplica,
   preservando seu segredo. Confirmar que corresponde a um preview adequado.
2. Conferir login e logout remotos após a configuração Firebase e de origem
   aplicada; valores de credenciais não devem entrar em arquivos ou logs.
3. Usar o novo preview registrado acima. Alterações de variáveis não corrigem
   deployments já gerados.
4. Em navegador sem sessão Vercel, abrir o link aprovado e verificar a landing.
   Sem sessão do QuantIA, verificar redirecionamento de `/app` para `/login`
   e recusa 401 nas APIs privadas (`POST /api/extract`, `POST /api/reportes`,
   `GET /api/auth/session`). Um bloqueio SSO ou resposta 503 não vale como 401.
5. Verificar identidade autenticada fora da allowlist: login recusado e APIs
   sem acesso. Não usar cookie forjado como prova de identidade validada;
   sessão válida de outro UID deve ser recusada com 403.
6. Com entrada privada do responsável, percorrer login autorizado, amostra,
   revisão, exportação e logout. Confirmar que `/app` e APIs voltam a recusar
   acesso depois do logout. Não registrar senhas, tokens ou cookies.

**Estado:** aceite remoto pendente. Os testes locais existentes não substituem
estas verificações no preview. A issue não deve ser encerrada enquanto os
itens acima não tiverem evidência.

Verificação HTTP sem cookies no novo deployment: raiz retorna 302. A proteção Vercel continua exigindo acesso aprovado; esta URL simples não é ainda um link compartilhável validado.
