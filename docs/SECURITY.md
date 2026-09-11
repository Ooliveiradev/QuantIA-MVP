# Segurança

Referência das defesas em vigor no QuantIA, o que cada uma cobre e o que ainda depende de configuração fora do código.

Escopo desta página: issues [#67](https://github.com/Ooliveiradev/QuantIA-MVP/issues/67) (firewall e rate limiting), [#68](https://github.com/Ooliveiradev/QuantIA-MVP/issues/68) (HTTPS e cabeçalhos), [#63](https://github.com/Ooliveiradev/QuantIA-MVP/issues/63) (proibição de segredos no código) e [#66](https://github.com/Ooliveiradev/QuantIA-MVP/issues/66) (auditoria de segurança, SAST, dependências e revisão manual), todas parte da epic [#57](https://github.com/Ooliveiradev/QuantIA-MVP/issues/57).

## Proteção de `/api/extract`

Cada chamada envia um PDF ao Gemini e consome a `GEMINI_API_KEY` do projeto. A rota é, portanto, um custo direto — e enquanto não houver autenticação (issue #60), ela é anônima. As três verificações abaixo rodam em `src/lib/security/request-guard.ts`, **antes** de o corpo da requisição ser lido na memória.

| Verificação | Rejeição              | Motivo                                                                                                        |
| ----------- | --------------------- | ------------------------------------------------------------------------------------------------------------- |
| Origem      | `403`                 | `Origin` presente e diferente do host da requisição — bloqueia uso da rota a partir de outro site.            |
| Tamanho     | `413`                 | `Content-Length` acima de 10 MB + envelope multipart, barrado antes de `formData()` carregar o corpo.         |
| Frequência  | `429` + `Retry-After` | 10 requisições por IP a cada 10 minutos, configurável por `RATE_LIMIT_MAX_REQUESTS` e `RATE_LIMIT_WINDOW_MS`. |

Requisições **sem** cabeçalho `Origin` passam pela primeira verificação: browsers sempre o enviam em `POST`, então quem não envia é cliente não-browser, para quem a barreira é o rate limit. Corpos sem `Content-Length` (transferência chunked) passam pela segunda e são barrados depois por `validatePdfFile`.

### Limitação do rate limiting em memória

O contador vive na memória da instância que atende a requisição. Em ambiente serverless há várias instâncias, e o teto efetivo é `limite × instâncias ativas`. Isso é uma **contenção**, não uma garantia.

O limite duro precisa ficar na borda, antes de a função ser invocada — daí o WAF abaixo. Um contador compartilhado (Vercel KV, Upstash) só passa a valer a pena junto com a cota por usuário, que depende de identidade e chega na issue #60.

### Configuração do WAF (passo manual, no painel da Vercel)

O código não configura a borda. No painel do projeto, em _Firewall_:

1. **Rate limit por IP** em `/api/extract`: 10 requisições por 10 minutos, ação _Deny_. Espelha o limite da aplicação, mas antes da invocação — é o que impede o custo de execução.
2. **Bot protection** ativa para a mesma rota.
3. **Attack Challenge Mode** disponível para acionar em pico anômalo.
4. **Alerta de volume**: notificação quando as invocações de `/api/extract` passarem do volume normal — sem isso, um abuso só aparece na fatura.

Ao alterar qualquer uma dessas regras, atualize esta seção no mesmo pull request.

## Cabeçalhos de segurança

Montados em `src/lib/security/headers.ts` e aplicados a todas as rotas por `next.config.ts`. O módulo vive fora do config para poder ser testado (`headers.test.ts`).

| Cabeçalho                   | Valor                                                          | Cobre                                                               |
| --------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------- |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload`                 | Impede que a primeira requisição parta em HTTP e seja interceptada. |
| `X-Content-Type-Options`    | `nosniff`                                                      | Impede o browser de reinterpretar o tipo de uma resposta.           |
| `X-Frame-Options`           | `DENY`                                                         | Clickjacking, em browsers antigos sem suporte a `frame-ancestors`.  |
| `Referrer-Policy`           | `strict-origin-when-cross-origin`                              | Vazamento de URL interna para terceiros.                            |
| `Permissions-Policy`        | `camera=(), microphone=(), geolocation=(), interest-cohort=()` | Recursos que a aplicação não usa.                                   |
| `Content-Security-Policy`   | ver abaixo                                                     | Injeção de script e de conteúdo de terceiros.                       |

O TLS em si vem da plataforma, que emite e renova o certificado e redireciona HTTP para HTTPS. O HSTS é enviado em qualquer ambiente porque o browser o **ignora** em resposta não-TLS — só passa a valer onde importa.

### Content-Security-Policy

A CSP estreia em modo `Report-Only`: o browser reporta violações sem bloquear nada. Isso é deliberado — uma CSP que bloqueia antes de ser observada em produção quebra a página para o usuário.

**Para promovê-la:** publique com `Report-Only`, acompanhe os relatórios de violação por alguns dias e, sem falso positivo, defina `CSP_ENFORCE=true` nas variáveis de ambiente. Nenhuma alteração de código é necessária.

As fontes não exigem exceção: `next/font/google` baixa a Geist em tempo de build e o pacote `material-symbols` entra no bundle de CSS, então tudo é servido pelo próprio domínio e `font-src 'self'` basta.

Duas frouxidões conhecidas, ambas exigidas pelo Next:

- `script-src 'unsafe-inline'` — o Next injeta o script de bootstrap inline. Eliminá-la exige nonce por requisição, o que significa middleware e renderização dinâmica em toda página; é a evolução natural quando houver sessão autenticada.
- `style-src 'unsafe-inline'` — estilos críticos do primeiro paint.

Em desenvolvimento a política também libera `'unsafe-eval'` e `ws:`, necessários ao HMR, e omite `upgrade-insecure-requests`, que atrapalharia em `http://localhost`.

## Segredos

Nenhuma credencial no código. O procedimento para adicionar variáveis e o passo a passo de rotação estão em [`CONVENTIONS.md`](./CONVENTIONS.md#gestão-de-segredos). O que garante a regra:

| Camada                             | O que faz                                                                                                             |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `.github/workflows/security.yml`   | gitleaks (versão fixa) sobre o histórico completo e sobre a árvore de trabalho, a cada push e pull request.           |
| `.gitleaks.toml`                   | Regras padrão do gitleaks mais o formato `sb_secret_` do Supabase; allowlist para arquivos que só descrevem formatos. |
| `eslint.config.mjs`                | Barra `process.env.NEXT_PUBLIC_*` fora da allowlist explícita — publicar no bundle passa a ser decisão revisada.      |
| `scripts/check-bundle-secrets.mjs` | Roda após o build no CI e varre `.next/static` procurando chaves de servidor, por valor e por formato conhecido.      |
| `server-only`                      | Quebra o build se um módulo de servidor for importado por código de cliente.                                          |

### Rodar a varredura localmente

```sh
gitleaks detect --config .gitleaks.toml --redact          # histórico do git
gitleaks detect --no-git --config .gitleaks.toml --redact # árvore de trabalho
```

A varredura de histórico sobre a branch `main` em `1ab1531` percorreu os 35 commits do repositório e **não encontrou nenhum vazamento** — nenhuma credencial jamais foi commitada.

A varredura da árvore de trabalho aponta o seu `.env.local`, e isso é esperado: o arquivo existe justamente para guardar as chaves reais. Ele está no `.gitignore` e nunca chega ao CI, onde só existe o que foi commitado. `node_modules/` e `.next/` ficam de fora da varredura pela allowlist — não são versionados, então nada ali pode ter sido commitado, e a entropia do código minificado só geraria falso positivo.

### Configuração do repositório (passo manual, no GitHub)

Em _Settings_ → _Code security_: habilitar **Secret scanning** e **Push protection**. O gitleaks pega o que já foi commitado; a push protection impede o commit de chegar ao servidor.

## SAST e Auditoria Contínua de Dependências (#66)

A proteção contra vulnerabilidades em código-fonte e componentes terceirizados é automatizada através de pipelines integradas ao ciclo de vida do desenvolvimento.

| Mecanismo                 | Configuração / Localização       | Execução                                                                   | Critério de Falha                                                                  |
| ------------------------- | -------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **CodeQL SAST**           | `.github/workflows/codeql.yml`   | Push na `main`, PRs e agendamento semanal (segundas às 06:00 UTC)          | Alertas de vulnerabilidade alta ou crítica no código JS/TS                         |
| **Dependabot**            | `.github/dependabot.yml`         | Semanal (segundas às 07:00 BRT) para ecossistemas `npm` e `github-actions` | Abertura automática de PRs de atualização e alertas de segurança                   |
| **npm audit no CI**       | `.github/workflows/ci.yml`       | A cada push e pull request no job de CI                                    | `npm audit --audit-level=high` (rejeita falhas de severidade `high` ou `critical`) |
| **Varredura de Segredos** | `.github/workflows/security.yml` | A cada push e pull request com `gitleaks` fixado na v8.24.3                | Qualquer chave, token ou credencial presente no git                                |

---

## Validação de Arquivos por Magic Number (#66)

Extensão de arquivo (`.pdf`) e cabeçalho `Content-Type` (`application/pdf`) são completamente manipuláveis pelo remetente da requisição HTTP. Para impedir upload de arquivos disfarçados (ex: executáveis, scripts ou binários renomeados), o sistema adota validação de **Magic Number**:

- **Assinatura binária canônica**: `%PDF-` (`0x25, 0x50, 0x44, 0x46, 0x2D`).
- **Validação no Cliente (`useFileUpload`)**: Inspeciona os primeiros 5 bytes via `file.slice(0, 5).arrayBuffer()` antes do envio. Usuários que tentam anexar arquivos incorretos recebem feedback instantâneo no navegador sem consumir tráfego de rede desnecessário.
- **Validação no Servidor (`/api/extract`)**: Antes de despachar os bytes para o motor de IA ou alocar buffers desnecessários, o Route Handler inspeciona rigorosamente os primeiros bytes do buffer binário através de `validatePdfFile(file, pdfBuffer)`. Arquivos sem a assinatura canônica são rejeitados com `400 Bad Request`.

---

## Relatório de Revisão Manual de Segurança

- **Data da Auditoria**: 11 de Setembro de 2026
- **Responsável**: Danilo Ribeiro (`@Ooliveiradev`) / Equipe de Engenharia
- **Status Geral**: ✅ **Aprovado sem pendências de severidade alta/crítica**
- **Periodicidade**: Reavaliação obrigatória a cada release significativa ou alteração estrutural no fluxo de entrada de dados.

### 1. Upload de Arquivos e Isolamento Binário

- **Ameaça**: Bypass de validação de extensão, envio de payloads maliciosos, estouro de buffer ou exaustão de disco.
- **Defesa implementada**:
  - Limite estrito de tamanho de 10 MB antes da leitura de corpo via `Content-Length` (`request-guard.ts`) e reforçado na leitura do arquivo (`validation.ts`).
  - Verificação de cabeçalho MIME (`application/pdf`), extensão case-insensitive (`.pdf`) e magic number `%PDF-` em profundidade.
  - O processamento reside 100% em memória volátil (`Buffer`), sem persistência temporária no sistema de arquivos do servidor.

### 2. Injeção de Prompt via Conteúdo de PDF (Prompt Injection / Jailbreak)

- **Ameaça**: Plantas com textos maliciosos ou metadados manipulados desenhados para instruir o Gemini a ignorar restrições ("Ignore previous instructions", vazamento de system prompt ou retorno de dados fora de escopo).
- **Defesa implementada**:
  - Prompt de sistema delimitado e estrito em `src/lib/ia/prompt.ts`, separando a persona e as regras do conteúdo do documento.
  - Uso de **Structured Outputs nativo do Gemini** (`responseSchema`) mapeado com Zod/JSON Schema em `src/lib/ia/extract.ts`. Mesmo que o texto da planta tente forçar uma saída livre ou markdown, a API do Gemini é coagida a entregar apenas o formato tipado `{ projeto, ambientes: [{ nome, area_m2, tipo_acabamento_informado }] }`.
  - Falhas de conformidade de schema disparam `ExtractionError("SCHEMA_MISMATCH")` e não são executadas no motor de cálculo.

### 3. Exposição de Dados Sensíveis em Erros e Logs

- **Ameaça**: Stack traces em respostas HTTP, vazamento de chaves de API (`GEMINI_API_KEY`) ou PII em logs de servidor.
- **Defesa implementada**:
  - Tratamento centralizado de erros em `src/app/api/extract/route.ts`: qualquer exceção interna não mapeada resulta em resposta genérica `500` com mensagem segura (`"Erro inesperado ao processar o PDF."`).
  - Erros de extração mapeados para códigos HTTP semânticos (400, 422, 429, 500, 502, 504) e mensagens amigáveis sem stacktrace.
  - `check-bundle-secrets.mjs` no CI assegura que nenhuma variável de ambiente restrita de servidor vaze para o bundle JavaScript compilado.

### 4. Configuração de CORS das Route Handlers

- **Ameaça**: Requisições de extração originadas de aplicações terceiras não autorizadas utilizando os créditos de IA do projeto.
- **Defesa implementada**:
  - O guarda de requisições `src/lib/security/request-guard.ts` inspeciona o cabeçalho `Origin`. Se o valor for diferente do host atendido pela aplicação, a requisição é terminada imediatamente com `403 Forbidden`.
  - Cabeçalhos defensivos globais (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`) protegem contra cross-origin hijacking e framing.

### 5. Retenção e Privacidade de Plantas Arquitetônicas

- **Ameaça**: Armazenamento indevido de projetos confidenciais ou violação de privacidade (LGPD).
- **Defesa implementada**:
  - Plantas enviadas para `/api/extract` são convertidas diretamente em memória (`Buffer.from(await file.arrayBuffer())`) e transmitidas como `inlineData` no payload TLS para o Gemini.
  - Nenhuma planta ou cópia em PDF é salva no disco local ou em bucket S3/Supabase Storage nesta rota.
  - Nenhum PDF arquitetônico do dataset de teste é versionado no repositório Git (protegido por `.gitignore`).

---

## Fora do escopo destas issues

Continuam abertas na epic #57 e não são cobertas por nada acima:

- **Cota de uso por usuário** e rate limiting por identidade — dependem de autenticação (#60).
- **Autorização e papéis** (#61) e **RLS no Supabase** (#62).

Enquanto #60 não existe, `/api/extract` é anônima por projeto: o rate limit por IP, a validação de magic number e o WAF são o que separa a chave do Gemini do público.
