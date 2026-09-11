# Arquitetura do QuantIA

Este documento complementa o [README](../README.md) e as [convenções de código](CONVENTIONS.md): descreve o fluxo de dados ponta a ponta (upload → extração → cálculo → renderização) e as decisões de arquitetura por trás dele. Para o contexto de produto (problema, roadmap, requisitos funcionais e não funcionais), veja o [PRD](PRD.md). Para a modelagem visual completa do sistema (casos de uso, classes de domínio, ER com RLS, sequência e componentes), consulte a [Modelagem UML](UML.md).

## Premissa arquitetural

> A IA lê e extrai dados da planta. Quem calcula é código determinístico.

Todo o resto deste documento é consequência dessa premissa: ela existe para garantir que o quantitativo final seja auditável e reproduzível — se o modelo errar a leitura de uma área, o erro é visível e isolado na etapa de extração; a matemática aplicada sobre o que foi lido nunca é a origem da falha.

## Stack

| Camada        | Tecnologia                                        | Onde vive                      |
| ------------- | ------------------------------------------------- | ------------------------------ |
| Front-end     | Next.js (App Router) + Tailwind + shadcn/ui       | `src/app`, `src/components`    |
| Back-end      | Next.js API Routes (Node.js runtime)              | `src/app/api/extract/route.ts` |
| Extração (IA) | Google Gen AI SDK — Gemini 2.5 Flash              | `src/lib/ia`                   |
| Cálculo       | TypeScript puro (sem I/O)                         | `src/lib/calculator`           |
| Persistência  | Supabase (Postgres) — reservado p/ próximas fases | `src/lib/supabase`             |

## Fluxo de dados

```mermaid
sequenceDiagram
    actor U as Usuário
    participant D as Dropzone (client)
    participant H as useFileUpload (client)
    participant R as POST /api/extract (server)
    participant G as Gemini (extractAmbientes)
    participant C as Motor de Cálculo (calcularQuantitativos)
    participant Dash as ResultsDashboard (client)

    U->>D: solta/seleciona projeto.pdf
    D->>H: selectFile(file)
    H->>H: validatePdfFile (tipo .pdf, ≤ 10MB)
    H->>R: fetch POST FormData{file}
    R->>R: validatePdfFile (revalidação no servidor)
    R->>G: PDF (base64) + prompt fixo, responseSchema JSON
    G-->>R: JSON {ambientes: [...]}
    R->>R: extractionResultSchema.safeParse (Zod)
    R->>C: calcularQuantitativos(ambientes)
    C-->>R: {areaTotalM2, areaComPerdaM2, itens[] + memória}
    R-->>H: {status: "ok", data, resultado}
    H->>Dash: state = success
    Dash-->>U: OverviewCard + MaterialsTable (com memória de cálculo)
```

Passo a passo, com os arquivos envolvidos:

1. **Seleção do arquivo** — `Dropzone` (`src/components/upload/dropzone.tsx`) captura o PDF; `useFileUpload` (`src/hooks/use-file-upload.ts`) controla a máquina de estados da UI (`idle → uploading → analyzing → calculating → success | error`).
2. **Validação no cliente** — `validatePdfFile` (`src/lib/upload/validation.ts`) checa extensão/MIME `.pdf` e limite de 10MB antes de qualquer round-trip de rede.
3. **Envio** — o hook monta um `FormData` e faz `fetch("/api/extract", { method: "POST" })`.
4. **Validação no servidor** — a rota (`src/app/api/extract/route.ts`) roda em `runtime = "nodejs"` (precisa de `Buffer`, incompatível com Edge Runtime) e **repete** a validação do arquivo — o backend nunca confia na validação do cliente.
5. **Extração (IA)** — `extractAmbientes` (`src/lib/ia/extract.ts`) envia o PDF em base64 e um prompt fixo e versionado (`src/lib/ia/prompt.ts`) ao Gemini (`src/lib/ia/client.ts`, modelo `gemini-2.5-flash`), forçando a saída em JSON via _Structured Output_ (`GEMINI_RESPONSE_SCHEMA`, `src/lib/ia/schema.ts`). Uma chamada que exceda `GEMINI_TIMEOUT_MS` (55s) é abortada via `AbortController`.
6. **Revalidação da resposta** — mesmo com o _Structured Output_ do Gemini, o JSON retornado é reparseado e validado contra `extractionResultSchema` (Zod). Erros são tipados em `ExtractionError`/`ExtractionErrorCode` (`EMPTY_RESPONSE`, `INVALID_JSON`, `SCHEMA_MISMATCH`, `TIMEOUT`, `UPSTREAM_ERROR`) e mapeados para status HTTP específicos na rota.
7. **Cálculo** — a lista de `Ambiente[]` validada é passada a `calcularQuantitativos` (`src/lib/calculator/calculator.ts`): soma as áreas, aplica 8% de perda e calcula consumo de argamassa colante (5 kg/m²) e rejunte (0,5 kg/m²) — índices centralizados em `src/lib/calculator/composicoes.ts`. Cada item de saída carrega também o texto de "memória de cálculo".
8. **Resposta** — a rota devolve `{ status: "ok", fileName, fileSize, data, resultado }` (tipos em `src/types/upload.ts`).
9. **Renderização** — `ResultsDashboard` (`src/components/dashboard/results-dashboard.tsx`) exibe `OverviewCard` (área total) e `MaterialsTable` (itens + memória de cálculo expansível por linha).

## Decisões de arquitetura

### A IA nunca calcula

O prompt (`src/lib/ia/prompt.ts`) instrui o modelo a extrair **somente** valores de área explicitamente escritos na planta — nunca estimar a partir da escala do desenho. Toda operação aritmética (soma de áreas, perda, consumo de material) vive em `src/lib/calculator`, um módulo de código puro (sem chamadas de rede/IA), testável isoladamente (`calculator.test.ts`) e auditável linha a linha através da memória de cálculo.

### Dupla validação da saída do modelo

O _Structured Output_ do Gemini (`responseSchema`) reduz a chance de saída fora do formato, mas não é uma garantia absoluta nem estável entre versões do provedor. Por isso a resposta é revalidada no servidor com um schema Zod independente (`extractionResultSchema`). Essa segunda camada desacopla o contrato interno do sistema (`Ambiente`, `ExtractionResult`) da garantia externa do provedor de IA.

### Fronteira servidor/cliente reforçada em tempo de build

Módulos que tocam segredos ou fazem I/O sensível — `src/lib/ia/client.ts`, `src/lib/ia/extract.ts`, `src/lib/supabase/server.ts` — importam `server-only`. Isso transforma um import acidental desses módulos em um componente de cliente em erro de build, em vez de um vazamento silencioso de `GEMINI_API_KEY` ou `SUPABASE_SERVICE_ROLE_KEY` para o browser.

### Dois clients Supabase, dois níveis de privilégio

`src/lib/supabase/client.ts` usa a _anon key_ (`NEXT_PUBLIC_*`, segura para o browser, respeita Row Level Security). `src/lib/supabase/server.ts` usa a _service role key_ (bypassa RLS, uso exclusivo em código de servidor). A separação em arquivos distintos torna o nível de privilégio explícito no import, em vez de depender de disciplina manual. Hoje o Supabase está provisionado, mas ainda não é consumido pelo fluxo de extração/cálculo — a integração é prevista para as Fases 2/3 (histórico de projetos).

### `/api/extract` roda em Node.js, não em Edge

A rota precisa de `Buffer` para converter o PDF recebido em base64 antes de enviá-lo ao Gemini — API indisponível no Edge Runtime. Por isso `runtime = "nodejs"` é declarado explicitamente no topo do arquivo.

### Composições de materiais centralizadas e hardcoded (MVP)

Os índices de consumo (`PERCENTUAL_PERDA_AREA`, `CONSUMO_ARGAMASSA_KG_M2`, `CONSUMO_REJUNTE_KG_M2`) vivem isolados em `src/lib/calculator/composicoes.ts`. Na Fase 1 são constantes; a extração para uma base de composições em banco (Supabase) na Fase 3 deve alterar apenas esse arquivo, sem tocar na lógica de `calculator.ts`.

### Erros tipados de ponta a ponta

`ExtractionErrorCode` distingue falhas de timeout, resposta vazia, JSON inválido, schema incompatível e erro do provedor. A rota mapeia cada código para um status HTTP apropriado (`HTTP_STATUS_BY_ERROR_CODE`), e o front-end usa a mensagem retornada para orientar o usuário — em vez de um 500 genérico para qualquer falha na cadeia de extração.

## Testes

Testes unitários ficam ao lado do arquivo testado (`*.test.ts`), rodados com [Vitest](https://vitest.dev/) (`npm run test`). O motor de cálculo (`src/lib/calculator/calculator.test.ts`) é o principal alvo de testes por ser código puro e determinístico — a extração via IA não é testada por unidade (depende de um serviço externo), mas seus contratos de entrada/saída são garantidos pelos schemas Zod.
