<div align="center">
  <img src="https://raw.githubusercontent.com/Ooliveiradev/QuantIA-MVP/main/public/preview-hero.png" alt="QuantIA Banner" width="100%" onerror="this.style.display='none'" />

  <h1>QuantIA</h1>

  <p>
    <strong>Plataforma SaaS de Inteligência Artificial para Levantamento Quantitativo de Materiais (Takeoff) e Orçamentação na Construção Civil</strong>
  </p>

  <p>
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/license-MIT-10b981?style=flat-square" alt="MIT License" />
    </a>
    <a href="https://nodejs.org">
      <img src="https://img.shields.io/badge/node-%3E%3D22-10b981?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 22" />
    </a>
    <img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Google_Gemini-2.5_Flash-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Google Gemini 2.5 Flash" />
    <img src="https://img.shields.io/badge/Supabase-Database-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Tests-Vitest%20%7C%20Playwright-252732?style=flat-square&logo=vitest&logoColor=white" alt="Tests" />
    <a href="https://github.com/Ooliveiradev/QuantIA-MVP/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/Ooliveiradev/QuantIA-MVP/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" />
    </a>
  </p>
</div>

---

## 🏗️ Visão Geral do Produto

O **QuantIA** é uma plataforma SaaS projetada para automatizar, padronizar e auditar o levantamento quantitativo de materiais (_material takeoff_) na construção civil a partir de plantas arquitetônicas em formato PDF.

O processo tradicional de levantamento na construção civil é manual, moroso e altamente vulnerável a erros humanos de escala, interpretação e digitação em planilhas. Embora plataformas BIM avancem no mercado, a esmagadora maioria das obras no Brasil ainda transaciona pranchas bidimensionais em PDF.

O QuantIA resolve esse gargalo combinando **Inteligência Artificial Multimodal** para a leitura visual dos elementos técnicos da prancha e um **Motor Matemático Determinístico** para calcular insumos, perdas e consumos conforme as tabelas oficiais **SINAPI** e **TCPO**, com geração de **Memória de Cálculo 100% auditável**.

### 🎯 A Premissa Fundamental da Arquitetura

> **A IA apenas lê; quem calcula é o código determinístico.**
>
> - **O Agente Extrator (`src/lib/ia/`)**: Lê visual e textualmente apenas os dados explicitamente escritos na prancha arquitetônica (nomes de ambientes, áreas em m², pavimentos e acabamentos). A IA está **estritamente proibida** de somar áreas, aplicar fórmulas ou inventar números a partir de estimativa de escala visual.
> - **O Motor de Cálculo (`src/lib/calculator/`)**: Executa 100% da matemática de forma determinística, aplicando coeficientes de perda, consumos de argamassa e rejunte com rastreabilidade formal.
> - **O Agente Auditor (`src/lib/auditor/`)**: Inspeciona a extração antes do cálculo, identifica dados ausentes na prancha (como cômodos sem cota de área) e alerta o orçamentista com avisos não-bloqueantes.

---

## ✨ Features

| Feature                                     | Descrição                                                                                                                                |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 📑 **Upload Inteligente de Plantas (PDF)**  | Ingestão simplificada via arrastar-e-soltar (_Drag & Drop_) com validação estrita no cliente e no servidor (limite de 10 MB).            |
| 🤖 **Agente Extrator Multimodal**           | Integração nativa com **Google Gemini 2.5 Flash** com _Structured Output_ (JSON Schema via Zod) para extração confiável sem alucinações. |
| 🧮 **Motor de Cálculo Determinístico**      | Cálculo matemático de pisos, revestimentos, argamassa colante e rejunte com perdas paramétricas normatizadas.                            |
| 🔍 **Agente Auditor de Inconsistências**    | Validação automatizada de integridade cadastral que detecta ausência de áreas e divergências antes do cálculo.                           |
| 📜 **Memória de Cálculo Auditável**         | Transparência total: cada item quantificado exibe um acordeão explicativo com fórmula, coeficientes e referências normativas.            |
| 📊 **Dashboard de Métricas & KPIs**         | Visão analítica com cards de área total (bruta e com perda), total de ambientes identificados e volume de insumos.                       |
| 🏷️ **Biblioteca Normativa (SINAPI / TCPO)** | Catálogo desacoplado de consumos e perdas oficiais com registro de fonte e vigência temporal.                                            |
| 🎯 **Acurácia Comprovada em Dataset Real**  | Validação contínua contra 10 projetos reais com gabarito profissional de engenharia civil (`npm run validar:dataset`).                   |
| 🛡️ **Segurança e Privacidade LGPD**         | Processamento efêmero em memória — o PDF não é persistido em disco nem versionado no repositório.                                        |
| 🚩 **Canal de Reporte de Divergências**     | Modal integrado para orçamentistas reportarem discordâncias de leitura na prancha diretamente à equipe.                                  |

---

## 🎨 Identidade Visual, UI/UX & Design System

Esta seção resume os princípios visuais da interface. Para o guia técnico e aprofundado com tokens, regras cromáticas e tipografia, consulte [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md), e para o manual oficial de marca e logotipo consulte [`docs/MANUAL-IDENTIDADE-VISUAL.md`](docs/MANUAL-IDENTIDADE-VISUAL.md).

### 🏛️ Conceito e Proposta Estética: _"Precision Engineering CAD meets Modern SaaS"_

O QuantIA adota uma identidade visual sóbria, elegante e altamente técnica. Inspirado na eficiência de ferramentas como **Linear**, **Raycast**, **Vercel** e no rigor métrico de softwares CAD modernos, o design prioriza:

1. **Alta Densidade de Informação**: Orçamentistas e engenheiros trabalham com múltiplos dados simultâneos; tabelas compactas e hierarquia clara superam espaços vazios desnecessários.
2. **Confiança e Rastreabilidade**: Todo número em tela precisa parecer sólido, auditável e defensável perante clientes e investidores.
3. **Ergonomia Visual para Longas Sessões**: Contraste calibrado (WCAG 2.1 AA) e suporte a Dark Mode para uso prolongado em escritórios de engenharia.

### 👥 Personas de Referência

- **Engenheiro Orçamentista**: Focado em precisão decimal, rapidez de extração e memória de cálculo defensável para propostas comerciais.
- **Arquiteto / Projetista**: Deseja verificar se as especificações de acabamento da planta foram compreendidas e mapeadas corretamente.
- **Diretor de Obra / Comprador**: Necessita do resumo sintético de sacos de argamassa, quilos de rejunte e caixas de piso para cotação direta com distribuidores.

### 🎨 Paleta de Cores e Tokens Visuais (OKLCH / Tailwind v4)

O sistema de design utiliza variáveis dinâmicas em espaço de cor **OKLCH** configuradas em `src/app/globals.css`:

| Papel                         | Light Mode                  | Dark Mode                   | Significado e Uso                                        |
| ----------------------------- | --------------------------- | --------------------------- | -------------------------------------------------------- |
| **Background**                | `oklch(1 0 0)`              | `oklch(0.145 0 0)`          | Fundo principal da aplicação.                            |
| **Foreground**                | `oklch(0.145 0 0)`          | `oklch(0.985 0 0)`          | Textos primários e títulos com alto contraste.           |
| **Primary (Slate Blueprint)** | `oklch(0.205 0 0)`          | `oklch(0.985 0 0)`          | Ações primárias, botões de ação e ênfase arquitetônica.  |
| **Card / Surface**            | `oklch(1 0 0)`              | `oklch(0.18 0 0)`           | Superfície elevada para cards de KPI, tabelas e modais.  |
| **Muted**                     | `oklch(0.97 0 0)`           | `oklch(0.269 0 0)`          | Fundos secundários, cabeçalhos de tabela e tags neutras. |
| **Muted Foreground**          | `oklch(0.556 0 0)`          | `oklch(0.708 0 0)`          | Textos secundários, legendas e metadados auxiliares.     |
| **Audit Warning (Âmbar)**     | `oklch(0.75 0.15 75)`       | `oklch(0.75 0.15 75)`       | Avisos de inconsistência e áreas ausentes na prancha.    |
| **Audit Success (Esmeralda)** | `oklch(0.62 0.17 145)`      | `oklch(0.62 0.17 145)`      | Indicadores de alta acurácia e cálculos homologados.     |
| **Destructive (Coral)**       | `oklch(0.577 0.245 27.325)` | `oklch(0.577 0.245 27.325)` | Erros de upload, falhas de conexão ou exclusões.         |
| **Border / Ring**             | `oklch(0.922 0 0)`          | `oklch(0.3 0 0)`            | Divisores sutis com raio de curvatura padrão `0.625rem`. |

### 🔤 Tipografia e Rigor Numérico

- **Texto e Interface**: Família Sans-serif contemporânea (`var(--font-sans)` — Geist Sans / Inter) com pesos regulares e seminegrito para legibilidade máxima.
- **Números Tabulares (`font-mono` / `tabular-nums`)**: **Obrigatório** para todas as áreas (m²), coeficientes, quantidades calculadas e percentuais. Garante que os pontos decimais fiquem verticalmente alinhados em tabelas orçamentárias.

### 📐 Iconografia Canônica

O projeto adota **exclusivamente** o **Google Material Symbols (Outlined)** através do componente padronizado:

```tsx
import { Icon } from "@/components/ui/icon";

<Icon name="architecture" className="text-primary" />
<Icon name="warning" className="text-amber-500" />
<Icon name="verified" className="text-emerald-500" />
```

> ⚠️ **Aviso de Convenção**: É expressamente proibido o uso de `lucide-react` ou SVGs inline soltos, mantendo a consistência visual em todo o ecossistema.

### 🧩 Catálogo de Componentes Centrais

1. **Upload Dropzone (`src/components/upload/`)**:
   - Estados de interação: `idle` (arraste ou selecione), `uploading` (envio), `analyzing` (análise IA), `calculating` (cálculo) e `error`/`success`.
   - Stepper visual indicando os estágios de processamento com animação de pulso.
2. **Auditor Alert Callout (`src/components/dashboard/auditor-warning.tsx`)**:
   - Card com borda de aviso em tom âmbar e ícone `warning`, listando claramente ambientes que demandam atenção ou conferência manual.
3. **Overview KPI Cards (`src/components/dashboard/overview-card.tsx`)**:
   - Exibição destacada da Área Total Bruta, Área com Perda (8%), Contagem de Ambientes e Badges de conformidade SINAPI.
4. **Tabela de Materiais com Memória (`src/components/dashboard/materials-table.tsx`)**:
   - Colunas: Material, Unidade Comercial, Quantidade Calculada e Ação de Memória de Cálculo.
   - Linha expansível com texto explicativo passo a passo da dedução matemática.
5. **Modal de Reporte de Inconsistências (`src/components/reporte/`)**:
   - Diálogo acessível em Base UI/Shadcn para orçamentistas sinalizarem qualquer discrepância na prancha analisada.

---

## 🏗️ Arquitetura

```
QuantIA-MVP/
├── src/
│   ├── app/                              # Next.js 16 App Router
│   │   ├── api/
│   │   │   └── extract/
│   │   │       └── route.ts              # Endpoint POST /api/extract (Node.js runtime)
│   │   ├── layout.tsx                    # Shell da aplicação (Fontes e Metadados)
│   │   ├── page.tsx                      # Página principal (Upload + Dashboard)
│   │   ├── globals.css                   # Tailwind v4, OKLCH Tokens e Material Symbols
│   │   └── error.tsx                     # Error boundaries para resiliência
│   │
│   ├── components/
│   │   ├── ui/                           # Primitivas de Design System (Base UI / Tailwind)
│   │   │   ├── button.tsx                # Botões com variantes (primary, outline, ghost)
│   │   │   ├── card.tsx                  # Superfícies de elevação visual
│   │   │   ├── table.tsx                 # Tabelas de alta densidade
│   │   │   ├── dialog.tsx                # Janelas modais e diálogos acessíveis
│   │   │   └── icon.tsx                  # Wrapper canônico de Material Symbols
│   │   ├── upload/                       # Componentes do fluxo de ingestão
│   │   │   ├── dropzone.tsx              # Área de Drag & Drop de arquivos PDF
│   │   │   ├── upload-card.tsx           # Orquestrador do fluxo de upload
│   │   │   ├── upload-stage-indicator.tsx# Stepper visual dos estágios de extração
│   │   │   └── upload-error.tsx          # Tratamento visual de falhas de envio
│   │   ├── dashboard/                    # Componentes de resultados orçamentários
│   │   │   ├── results-dashboard.tsx     # Shell principal de visualização de resultados
│   │   │   ├── overview-card.tsx         # Cards de resumo de áreas e totais
│   │   │   ├── materials-table.tsx       # Tabela quantitativa com acordeão de memória
│   │   │   └── auditor-warning.tsx       # Alertas de inconsistências na planta
│   │   └── reporte/                      # Ferramenta de feedback técnico
│   │       ├── report-issue-button.tsx   # Gatilho de abertura de reporte
│   │       └── report-issue-modal.tsx    # Modal para relatório de erros de leitura
│   │
│   ├── lib/
│   │   ├── ia/                           # Agente Extrator Multimodal
│   │   │   ├── client.ts                 # Google GenAI SDK (Gemini 2.5 Flash)
│   │   │   ├── extract.ts                # Orquestrador de inferência e timeouts (55s)
│   │   │   ├── prompt.ts                 # Prompt de engenharia estrito antialucinação (v3)
│   │   │   └── schema.ts                 # JSON Schema para Structured Output
│   │   ├── calculator/                   # Motor Matemático Determinístico
│   │   │   ├── calculator.ts             # Funções puras de cálculo de materiais e perdas
│   │   │   └── composicoes.ts            # Tabela de consumo oficial (SINAPI / TCPO)
│   │   ├── auditor/                      # Agente de Consistência e Regras
│   │   │   └── auditor.ts                # Detecção de áreas omissas e cálculo de confiança
│   │   ├── supabase/                     # Camada de Persistência (Fase 2 / 3)
│   │   │   ├── client.ts                 # Supabase Client com Anon Key (Browser)
│   │   │   └── server.ts                 # Supabase Server com Service Role (Server-only)
│   │   └── validation/                   # Motor de benchmarking contra o dataset
│   │       └── dataset-comparator.ts     # Comparação determinística contra gabaritos
│   │
│   ├── hooks/
│   │   └── use-file-upload.ts            # Máquina de estados do fluxo de upload
│   └── types/
│       ├── ambiente.ts                   # Interfaces de cômodos, áreas e acabamentos
│       ├── calculator.ts                 # Estrutura de materiais calculados e memórias
│       └── upload.ts                     # Contratos de API da rota /api/extract
│
├── dataset/                              # 10 Projetos Reais de Validação (Plantas + Gabaritos)
├── docs/                                 # Documentação Técnica e Arquitetural Aprofundada
│   ├── PRD.md                            # Product Requirements Document
│   ├── ARCHITECTURE.md                   # Diagramas de fluxo e decisões de stack
│   ├── UML.md                            # Modelagem de Classes, Sequência e Casos de Uso
│   ├── CONVENTIONS.md                    # Convenções de código e estrutura
│   ├── ROADMAP.md                        # Metodologia em 7 etapas e evolução
│   └── CONFIABILIDADE-E-METRICAS.md      # Dossiê de testes e métricas reais
└── scripts/
    ├── validar-dataset.ts                # Script de auditoria automatizada do dataset
    └── check-bundle-secrets.mjs          # Auditoria de segurança de segredos no build
```

---

### 🔄 Fluxo de Dados Ponta a Ponta

```
+-----------------------------------------------------------------------------------+
| 1. Cliente (Browser)                                                              |
|   Usuário solta o PDF -> Dropzone valida tipo e tamanho (<= 10MB)                |
|   useFileUpload gerencia máquina de estados (idle -> uploading -> analyzing)      |
+----------------------------------------+------------------------------------------+
                                         | FormData { file: PDF }
                                         v
+-----------------------------------------------------------------------------------+
| 2. Next.js API Server (runtime: "nodejs") - POST /api/extract                     |
|   Revalida integridade do arquivo em Buffer de memória (sem salvar em disco)      |
|   Converte para payload Base64 seguro com timeout estrito de 55s                  |
+----------------------------------------+------------------------------------------+
                                         | Base64 Buffer + Prompt v3 + Structured Schema
                                         v
+-----------------------------------------------------------------------------------+
| 3. Google Gemini 2.5 Flash (Agente Extrator Multimodal)                          |
|   Lê apenas textos e cotas explicitamente impressas na prancha arquitetônica      |
|   Devolve JSON estrito: { ambientes: [ { nome, area_m2, pavimento, acabamento } ] }|
+----------------------------------------+------------------------------------------+
                                         | JSON Payload
                                         v
+-----------------------------------------------------------------------------------+
| 4. Servidor Next.js (Validação e Auditoria)                                      |
|   - SafeParse com Zod (extractionResultSchema) para blindagem de tipagem          |
|   - Agente Auditor (auditor.ts): Detecta áreas nulas e calcula nível de confiança |
|   - Motor de Cálculo (calculator.ts): Aplica 8% perda, argamassa e rejunte SINAPI |
+----------------------------------------+------------------------------------------+
                                         | Resposta Estruturada { data, resultado, alertas }
                                         v
+-----------------------------------------------------------------------------------+
| 5. Renderização (Client Dashboard)                                               |
|   - OverviewCard: Totais de área e insumos calculados                             |
|   - AuditorWarning: Alertas de eventuais ambientes sem cota                       |
|   - MaterialsTable: Tabela com memória de cálculo expansível por item             |
+----------------------------------------+------------------------------------------+
```

---

## 🚀 Começando

### Pré-requisitos

| Ferramenta                | Versão Mínima | Finalidade                                                                                 |
| ------------------------- | ------------- | ------------------------------------------------------------------------------------------ |
| **Node.js**               | 22+ (LTS)     | Runtime JavaScript e ambiente de compilação Next.js                                        |
| **npm**                   | 10+           | Gerenciador de dependências                                                                |
| **Google Gemini API Key** | Gratuita      | Chave de inferência multimodal ([aistudio.google.com](https://aistudio.google.com/apikey)) |
| **Supabase**              | Provisionado  | Banco relacional para histórico (Fases 2 e 3)                                              |

---

### 1. Clonar o repositório

```bash
git clone https://github.com/Ooliveiradev/QuantIA-MVP.git
cd QuantIA-MVP
```

### 2. Configurar as variáveis de ambiente

Copie o arquivo de exemplo para o arquivo local de desenvolvimento:

```bash
cp .env.example .env.local
```

Abra o arquivo `.env.local` e preencha suas chaves. Para execução local do MVP de extração e cálculo, a única chave estritamente necessária é a `GEMINI_API_KEY`:

```env
GEMINI_API_KEY="sua_chave_do_google_ai_studio"
```

### 3. Instalar dependências

```bash
npm install
```

### 4. Executar o servidor de desenvolvimento

```bash
npm run dev
```

Acesse a aplicação no navegador em **[http://localhost:3000](http://localhost:3000)**.

### 5. Validar o Pipeline contra o Dataset de 10 Projetos Reais

O repositório inclui uma suíte automatizada de calibração que confronta o sistema contra 10 pranchas arquitetônicas reais:

```bash
# Executa a auditoria das regras de cálculo e composição
npm run validar:dataset -- --sem-ia
```

---

## 🔑 Variáveis de Ambiente

| Variável                        | Obrigatoriedade | Escopo                   | Descrição                                                                                        |
| ------------------------------- | --------------- | ------------------------ | ------------------------------------------------------------------------------------------------ |
| `GEMINI_API_KEY`                | ✅ Obrigatória  | Servidor (`server-only`) | Chave da API do Google Gemini, obtida em [Google AI Studio](https://aistudio.google.com/apikey). |
| `GEMINI_MODEL`                  | ⚠️ Opcional     | Servidor                 | Sobrescreve o modelo padrão de extração (padrão: `gemini-2.5-flash`).                            |
| `NEXT_PUBLIC_SUPABASE_URL`      | ⚠️ Opcional     | Cliente / Servidor       | URL pública do projeto Supabase (Fase 2/3).                                                      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ⚠️ Opcional     | Cliente (Público)        | Chave anônima segura para o navegador com Row Level Security.                                    |
| `SUPABASE_SERVICE_ROLE_KEY`     | ⚠️ Opcional     | Servidor (`server-only`) | Chave administrativa do Supabase para rotinas de backend.                                        |
| `CSP_ENFORCE`                   | ⚠️ Opcional     | Servidor                 | Ativa o bloqueio rígido de Content Security Policy (padrão: `false` / Report-Only).              |

> 🔒 **Regra de Segurança Inegociável**: Variáveis secretas **nunca** devem receber o prefixo `NEXT_PUBLIC_`. O build de produção executa o script `npm run security:bundle` para assegurar que nenhum segredo seja vazado nos pacotes públicos JavaScript.

---

## 📐 Motor de Cálculo & Metodologia da Engenharia

Toda a quantificação gerada no QuantIA segue parâmetros técnicos formais, transparentes e reproduzíveis:

### 1. Fórmulas de Cálculo de Materiais

$$A_{\text{calculada}} = A_{\text{lida}} \times (1 + P_{\text{padrao}})$$

Onde:

- $A_{\text{lida}}$: Somatório das áreas em m² dos ambientes com o acabamento correspondente.
- $P_{\text{padrao}}$: Coeficiente de perda padrão para assentamento de pisos cerâmicos/porcelanatos (**8%** ou `0.08`).

$$Q_{\text{argamassa}} = A_{\text{calculada}} \times C_{\text{argamassa}}$$
$$Q_{\text{rejunte}} = A_{\text{calculada}} \times C_{\text{rejunte}}$$

Onde:

- $C_{\text{argamassa}}$: Consumo de argamassa colante ACIII = **5,00 kg/m²** (norma técnica SINAPI/TCPO).
- $C_{\text{rejunte}}$: Consumo de rejunte cimentício = **0,50 kg/m²**.

### 2. Fontes de Dados e Rastreabilidade Normativa

As composições unitárias encontram-se centralizadas em `src/lib/calculator/composicoes.ts` com rastreabilidade completa:

- **Piso Cerâmico / Porcelanato**: SINAPI — Caixa Econômica Federal (Composição Analítica Oficial).
- **Argamassa Colante ACIII**: TCPO PINI (Tabela de Composições de Preços para Orçamentos).
- **Rejunte Cimentício**: Boletim Técnico SINAPI de Revestimentos Cerâmicos.

### 3. Matriz de Confiança e Auditoria Determinística

Diferente de sistemas ingênuos onde a IA autoavalia sua confiança com alto viés de hiperconfiança (_overconfidence bias_), o QuantIA calcula o nível de confiança de forma **100% determinística**:

|    Nível     | Critério Determinístico                                                 | Ação na Interface                                                       |
| :----------: | ----------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 🟢 **Alta**  | Nome do ambiente identificado com área numérica em m² explícita.        | Cálculo direto exibido sem avisos adicionais.                           |
| 🟡 **Média** | Nome identificado, porém com área omitida na prancha (`area_m2: null`). | Card do Auditor emite aviso não-bloqueante solicitando inserção manual. |
| 🔴 **Baixa** | Ambiguidade de nomenclatura ou leitura conflituosa de cota.             | Sinalização em destaque para revisão do orçamentista.                   |

---

## 🛠️ Scripts Disponíveis

| Comando                   | Descrição                                                                           |
| ------------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`             | Inicia o servidor local de desenvolvimento do Next.js na porta 3000.                |
| `npm run build`           | Compila a aplicação para produção com checagem estrita de tipos TypeScript (`tsc`). |
| `npm run start`           | Serve o build de produção compilado.                                                |
| `npm run lint`            | Executa a verificação estrita de estilo e regras de código via ESLint.              |
| `npm run format`          | Aplica formatação automática em todos os arquivos com Prettier.                     |
| `npm run format:check`    | Verifica a conformidade de formatação sem alterar os arquivos.                      |
| `npm run test`            | Roda a suíte completa de testes unitários com Vitest.                               |
| `npm run test:watch`      | Executa os testes unitários em modo interativo de monitoramento.                    |
| `npm run test:coverage`   | Gera relatório detalhado de cobertura de testes unitários.                          |
| `npm run test:e2e`        | Executa testes ponta a ponta em navegador com Playwright.                           |
| `npm run validar:dataset` | Executa o teste de calibração contra os 10 projetos reais do dataset.               |
| `npm run doctor`          | Executa o diagnóstico de saúde React (performance, acessibilidade e boas práticas). |
| `npm run security:bundle` | Audita os artefatos compilados do cliente garantindo ausência de segredos.          |

---

## 🩺 Hábito Obrigatório Pré-Merge (Checklist de Qualidade)

Antes de qualquer merge para a branch `main` ou publicação de release, o projeto exige aprovação estrita nos 5 passos:

```bash
# 1. Testes unitários (100% de aprovação)
npm test

# 2. Linter (Zero warnings e zero errors)
npm run lint

# 3. Diagnóstico de saúde React
npm run doctor

# 4. Build estrito de produção
npm run build

# 5. Auditoria de segredos no bundle do cliente
npm run security:bundle
```

---

## 📋 Roadmap & Evolução

- [x] **Fase 1 (MVP — Concluída)**
  - [x] Ingestão e validação segura de pranchas arquitetônicas em PDF
  - [x] Extração autônoma de ambientes via Google Gemini 2.5 Flash
  - [x] Motor de cálculo determinístico para pisos e acabamentos
  - [x] Memória de cálculo auditável com fontes SINAPI/TCPO
  - [x] Dataset de calibração contínua com 10 projetos reais
  - [x] Design System baseado em Tailwind v4 e Material Symbols
- [ ] **Fase 2 (Alvenaria, Paredes e Valores Derivados)**
  - [ ] Levantamento de áreas de paredes e fechamentos verticais
  - [ ] Leitura e dedução de quadros de esquadrias (portas e janelas)
  - [ ] Quantificação de blocos cerâmicos/concreto, cimento, areia e reboco
  - [ ] Introdução formal da classe _Valor Derivado_ na memória de cálculo
- [ ] **Fase 3 (SaaS Enterprise & Multi-tenant)**
  - [ ] Autenticação de usuários via Supabase Auth
  - [ ] Histórico persistente de projetos com isolamento via RLS
  - [ ] Customização de composições e tabelas próprias de construtoras
  - [ ] Exportação avançada de orçamentos para Excel (.xlsx), PDF e integração com OrçaFascil / SIENGE

---

## 📚 Documentação Complementar

Para aprofundar nos detalhes de negócio, arquitetura e engenharia do projeto:

- 📄 **[Documento de Requisitos do Produto (PRD)](docs/PRD.md)**: Especificação funcional completa, perfis de acesso e LGPD.
- 📐 **[Modelagem Arquitetural UML](docs/UML.md)**: Diagramas formais de Casos de Uso, Classes, Entidade-Relacionamento e Sequência.
- 🏛️ **[Arquitetura e Decisões de Stack](docs/ARCHITECTURE.md)**: Detalhamento técnico do fluxo de dados e fronteiras servidor/cliente.
- 📁 **[Estrutura de Pastas e Convenções](docs/CONVENTIONS.md)**: Guia de padrões de código, nomenclaturas e Server Components.
- 🗺️ **[Roadmap da Metodologia em 7 Etapas](docs/ROADMAP.md)**: Histórico de construção e planejamento estratégico.
- 📊 **[Dossiê de Confiabilidade e Métricas Reais](docs/CONFIABILIDADE-E-METRICAS.md)**: Auditoria sobre o dataset e viés de hiperconfiança da IA.
- 🔍 **[Relatório de Extraibilidade de Plantas](docs/EXTRAIBILIDADE.md)**: O que a visão computacional realmente enxerga na prancha.
- 🔒 **[Dossiê de Segurança e Blindagem](docs/SECURITY.md)**: Defesas de CSP, Rate Limiting e integridade de bundle.
- 🎨 **[Diretrizes de Identidade Visual e Design System](docs/DESIGN-SYSTEM.md)**: Manifesto estético, tokens cromáticos funcionais, tipografia e iconografia canônica.
- 📐 **[Manual Completo de Identidade Visual e Logotipo](docs/MANUAL-IDENTIDADE-VISUAL.md)**: Anatomia do símbolo (Bounding Box & Eixos de precisão), assinatura nominal e lockups.
- 📂 **[Dataset de Validação](dataset/README.md)**: Metodologia dos 10 projetos reais e gabaritos de engenharia.

---

## 🤝 Contribuindo

Contribuições são fundamentais para a evolução do QuantIA. Para manter a estabilidade da plataforma:

1. Abra uma _Issue_ descrevendo a melhoria ou correção pretendida.
2. Crie uma branch a partir da `main` (`feature/minha-feature` ou `fix/meu-ajuste`).
3. Assegure-se de que os 5 passos do **Checklist Pré-Merge** passem com 100% de sucesso.
4. Abra um _Pull Request_ detalhando as alterações e testes realizados.

---

## 📄 Licença

Distribuído sob a licença **MIT**. Consulte o arquivo [LICENSE](./LICENSE) para mais detalhes.

---

<div align="center">
  <p>Desenvolvido com excelência técnica e dedicação no Brasil 🇧🇷</p>
  <p><strong>Danilo Ribeiro (Ooliveiradev)</strong></p>
</div>
