# Acesso à beta — Firebase

## Fluxo e autorização

A apresentação em `/` é pública. A conta convidada entra em `/login` com
Firebase Authentication (e-mail e senha). O cliente mantém a identidade do SDK
somente em memória, entrega o ID token ao servidor e faz `signOut` após receber
um cookie de sessão. O cookie é HttpOnly, SameSite=Lax, Path=/, dura oito horas
e usa `Secure` e o prefixo `__Host-` em produção.

O servidor valida o ID token com Firebase Admin, exige autenticação recente,
e-mail verificado e UID exatamente igual a `FIREBASE_BETA_ALLOWED_UID`. Cada
acesso a `/app`, `/api/extract` e `/api/reportes` valida novamente o cookie de
sessão com checagem de revogação. Nenhum campo fornecido pelo browser, e-mail
ou atributo de perfil concede acesso. Sem configuração, o acesso falha fechado
com 503. Sem sessão: 401; outra identidade verificada: 403. O formulário usa
erro genérico para não revelar se a conta tem convite.

Não há formulário de cadastro público no QuantIA. O provedor de e-mail e senha
do Firebase pode permitir criação de contas via API; a allowlist de UID ainda
impede o acesso ao workspace. Monitorar abusos e cotas do Auth separadamente.

Login e logout exigem `Origin` correto e recusam requisições cross-site. O
login limita 10 tentativas por IP a cada 15 minutos e aceita até 8 KiB no corpo.
Extração e reportes têm também limite por identidade e operação. Os contadores
atuais vivem em cada processo; implantações com várias instâncias precisam de
limites equivalentes na borda. `APP_ORIGIN` define a origem externa atrás de
proxy HTTPS. Redirecionamentos após login são fixos para `/app`.

Logout remove o cookie local e avisa outras abas. Uma sessão já emitida pode
ser revogada no Firebase Admin; a checagem em cada requisição detecta a
revogação. Como o cliente não retém uma sessão SDK, uma nova entrada exige
e-mail e senha. A interface remove os dados locais de projetos e escopos ao
entrar, sair ou detectar expiração. Falha de rede não é confundida com sessão
expirada. Se o navegador impedir a limpeza, o login é bloqueado até intervenção
manual.

## Firestore e Analytics

`/api/reportes` grava em `reportes/{id}` via Firebase Admin, depois de validar
sessão, origem, tamanho e campos. O ID do usuário vem exclusivamente da sessão.
PDFs anexados são rejeitados nesta beta; o servidor não simula armazenamento.
As regras em `firestore.rules` negam todas as leituras e escritas diretas pelo
SDK cliente. O servidor Admin ignora regras e deve permanecer protegido pelos
controles acima. Dados de cálculo e histórico do navegador não foram migrados
para Firestore nesta etapa.

O SDK do Google Analytics só é carregado após consentimento explícito. A escolha
fica no navegador e pode ser alterada pelo controle “Privacidade”. A aplicação
não envia PDF, resultado, nome ou e-mail em eventos próprios.

## Provisionamento

O servidor de produção precisa de Node.js 22 ou superior para carregar o
Firebase Admin SDK. O requisito em `package.json` também seleciona uma versão
compatível nos novos deployments da Vercel.

1. No projeto Firebase `quantia-d533b`, mantenha Authentication por e-mail e
   senha habilitado e o Firestore `(default)` Standard em `southamerica-east1`.
2. Crie a conta convidada em Authentication, marque o e-mail como verificado
   após confirmar a identidade e copie o UID para `FIREBASE_BETA_ALLOWED_UID`.
   A senha deve ser escolhida/introduzida pelo responsável, fora do repositório.
3. Configure as variáveis públicas do aplicativo web (`NEXT_PUBLIC_FIREBASE_*`)
   a partir do console. Configure `FIREBASE_SERVICE_ACCOUNT_JSON` apenas no
   servidor ou use `GOOGLE_APPLICATION_CREDENTIALS` com acesso controlado.
   Nunca publique a chave privada nem a inclua em `NEXT_PUBLIC_*`.
4. Configure `GEMINI_API_KEY` no servidor e `APP_ORIGIN` para a URL pública
   HTTPS. Verifique cotas e limites na borda antes de expor a beta.
5. Confira as regras remotas do Firestore: devem negar acesso direto. O arquivo
   versionado é a fonte da configuração; uma mudança local não altera o remoto
   até aplicação explícita e verificação no console.
6. Teste na implantação: visitante barrado, conta convidada aceita, outra
   conta recusada, reporte persistido, acesso direto ao Firestore negado,
   expiração/logout e consentimento de Analytics. Só então troque o site ativo.

O inventário do Supabase anterior encontrou zero `reportes`; as outras tabelas
de composição consultadas não estavam disponíveis nesse ambiente. Não há
registros nessas rotas para copiar nesta migração. O histórico local dos
navegadores pertence a cada usuário e não é transferido automaticamente.

## Verificação local

`npm test` cobre sessão, autorização, CSRF, limites e gravação de reportes com
mocks. `npm run test:e2e` inicia o emulador oficial do Firebase Auth na porta
9099, cria duas contas sintéticas verificadas e exercita o fluxo de login real
sem credenciais de produção. Não existe desvio de autenticação no produto.
`npm run build` e `npm run security:bundle` verificam a compilação e a ausência
de segredos de servidor nos arquivos públicos.
