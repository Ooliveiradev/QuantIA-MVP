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

## Arquitetura de 5 Agentes Especializados (Issue #90, #91, #88 e Agente Exportador)

O processamento e a entrega do QuantIA são estruturados em 5 agentes modulares com fronteiras e contratos estritos:

| Agente | Módulo | Entrada | Saída | Responsabilidade |
| --- | --- | --- | --- | --- |
| **1. Extrator Multimodal** | `src/lib/ia/` | PDF da prancha (base64) | `ExtractionResult` (ambientes, cotas, esquadrias) | Leitura estrita antialucinação via Gemini 2.5 Flash. |
| **2. Quantificador** | `src/lib/quantificador/` | Dados extraídos (Agente 1) | `GrandezasFisicas` (m², m, m³, un) | Medição física pura do edifício (pisos, perímetros, paredes, vãos, volumes). |
| **3. Compositor** | `src/lib/composicoes/` | `GrandezasFisicas` + Premissas | `ResultadoCalculo` (materiais, perdas, consumos) | Aplica perdas normativas e coeficientes SINAPI / TCPO. |
| **4. Auditor** | `src/lib/auditor/` | Cadeia completa (1, 2 e 3) | `Inconsistencia[]` (alta, média, baixa) | Varre inconsistências arquitetônicas e de cálculo com ações sugeridas. |
| **5. Exportador Inteligente** | `src/lib/export/` | Cadeia auditada + Configuração | Planilhas Excel (.xlsx), CSV, JSON, PDF | Orquestra personalização por projeto/cliente, parecer executivo narrativo e design executivo de alto padrão. |

## Fluxo de dados

```mermaid
sequenceDiagram
    actor U as Usuário
    participant D as Dropzone (client)
    participant H as useFileUpload (client)
    participant R as POST /api/extract (server)
    participant A1 as Agente Extrator (src/lib/ia)
    participant G as Google Gemini API
    participant A2 as Agente Quantificador (src/lib/quantificador)
    participant A3 as Agente Compositor (src/lib/composicoes)
    participant A4 as Agente Auditor (src/lib/auditor)
    participant Dash as ResultsDashboard (client)
    participant A5 as Agente Exportador (src/lib/export)

    U->>D: solta/seleciona projeto.pdf
    D->>H: selectFile(file)
    H->>H: validatePdfFile (tipo .pdf, ≤ 10MB)
    H->>R: fetch POST FormData{file}
    R->>R: validatePdfFile (revalidação no servidor)
    
    %% Agente 1
    R->>A1: extractAmbientes(pdfBuffer)
    A1->>G: generateContent (prompt v3 antialucinação)
    G-->>A1: JSON estruturado
    A1-->>R: ExtractionResult (ambientes, esquadrias, pé-direito)

    %% Agente 2
    R->>A2: quantificarGrandezas(ambientes, opcoes)
    A2-->>R: GrandezasFisicas (m², m, m³, un)

    %% Agente 3
    R->>A3: aplicarComposicoes(grandezas, opcoes, ambientes)
    A3-->>R: ResultadoCalculo (itens, perdas, SINAPI/TCPO)

    %% Agente 4
    R->>A4: auditarCadeia({ ambientes, grandezas, resultado })
    A4-->>R: Inconsistencia[] (alta, media, baixa)

    R-->>H: {status: "ok", data, resultado, inconsistencias}
    H->>Dash: state = success
    Dash-->>U: OverviewCard + MaterialsTable + Memória + AuditorWarning

    %% Agente 5
    U->>Dash: clica em Exportar Orçamento / Excel
    Dash->>A5: ExportModal (personalização, tema, parecer)
    A5-->>U: Planilha Executiva estilizada (.xlsx) com fórmulas
```

Passo a passo, com os arquivos envolvidos:

1. **Seleção do arquivo** — `Dropzone` (`src/components/upload/dropzone.tsx`) captura o PDF; `useFileUpload` (`src/hooks/use-file-upload.ts`) controla a máquina de estados da UI (`idle → uploading → analyzing → calculating → success | error`).
2. **Validação no cliente** — `validatePdfFile` (`src/lib/upload/validation.ts`) checa extensão/MIME `.pdf` e limite de 10MB antes de qualquer round-trip de rede.
3. **Envio** — o hook monta um `FormData` e faz `fetch("/api/extract", { method: "POST" })`.
4. **Validação no servidor** — a rota (`src/app/api/extract/route.ts`) roda em `runtime = "nodejs"` (precisa de `Buffer`, incompatível com Edge Runtime) e **repete** a validação do arquivo — o backend nunca confia na validação do cliente.
5. **Agente 1 (Extração IA)** — `extractAmbientes` (`src/lib/ia/extract.ts`) envia o PDF em base64 e prompt versionado ao Gemini (`src/lib/ia/client.ts`), forçando saída em JSON via _Structured Output_.
6. **Agente 2 (Quantificação Física)** — `quantificarGrandezas` (`src/lib/quantificador/quantificador.ts`) calcula as grandezas físicas reais do edifício em m², m, m³ e unidades (pisos, perímetros brutos e líquidos, pé-direito, área de paredes e contagem de esquadrias). Módulo puro sem materiais ou perdas.
7. **Agente 3 (Composições Normativas)** — `aplicarComposicoes` (`src/lib/composicoes/compositor.ts`) recebe as grandezas físicas e aplica perdas por material, consumos SINAPI / TCPO e constrói a memória de cálculo estruturada.
8. **Agente 4 (Auditoria de Cadeia)** — `auditarCadeia` (`src/lib/auditor/auditor.ts`) analisa a extração, grandezas e resultados em busca de áreas ausentes, acabamentos ausentes, áreas atípicas fora de faixa, duplicidades e baixa confiança, categorizando por severidade.
9. **Resposta** — a rota devolve `{ status: "ok", fileName, fileSize, data, resultado, inconsistencias }` (tipos em `src/types/upload.ts`).
10. **Renderização** — `ResultsDashboard` (`src/components/dashboard/results-dashboard.tsx`) exibe `OverviewCard`, `MaterialsTable` (com memória modular expansível) e `AuditorWarning` com severidades.

## Decisões de arquitetura

### A IA nunca calcula: separação entre Quantificador e Composições

O Agente 1 (IA) apenas lê o que está grafado na prancha. O cálculo é 100% determinístico e separado em duas camadas: o **Quantificador** extrai grandezas físicas reais (um fato do edifício, imutável independentemente da tabela de composição adotada) e o **Compositor** converte essas grandezas em quantidades de insumos, aplicando perdas e consumos normativos. Essa separação permite isolar a causa raiz de qualquer divergência e viabiliza a futura troca de tabelas de composição (SINAPI, TCPO ou índices próprios) sem alterar o código que mede o edifício.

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

### Motor Geométrico in-process em TypeScript (ADR 0001)

Conforme registrado formalmente no [ADR 0001: Manutenção do Motor Geométrico em TypeScript vs. Python](./adr/0001-motor-geometrico-typescript-vs-python.md), o subsistema geométrico do Agente Quantificador (`src/lib/quantificador/geometria.ts`) permanece integralmente implementado em TypeScript no mesmo runtime da aplicação. Os dados extraídos pelo modelo multimodal são escalares e textuais (não polígonos vetoriais densos), tornando a computação in-process infinitamente mais rápida (< 2ms) e preservando 100% do orçamento de latência da rota (`GEMINI_TIMEOUT_MS = 50s`, Issue #78).

### Delimitação Estrita de Insumos da Obra

Para evitar promessas de quantificação impossíveis em plantas baixas ou estimativas por alucinação, todos os materiais suportados pelo sistema estão mapeados em [docs/COBERTURA-MATERIAIS.md](./COBERTURA-MATERIAIS.md) com suas respectivas classes de dados (Lido, Derivado, Parametrizado) e documentos de origem.

## Testes

Testes unitários ficam ao lado do arquivo testado (`*.test.ts`), rodados com [Vitest](https://vitest.dev/) (`npm run test`). O motor de cálculo (`src/lib/calculator/calculator.test.ts`) é o principal alvo de testes por ser código puro e determinístico — a extração via IA não é testada por unidade (depende de um serviço externo), mas seus contratos de entrada/saída são garantidos pelos schemas Zod.
