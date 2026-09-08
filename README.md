# QuantIA

[![CI](https://github.com/Ooliveiradev/QuantIA-MVP/actions/workflows/ci.yml/badge.svg)](https://github.com/Ooliveiradev/QuantIA-MVP/actions/workflows/ci.yml)

## Documentação

- [Estrutura de pastas e convenções de código](docs/CONVENTIONS.md)
- [Arquitetura e fluxo de dados](docs/ARCHITECTURE.md)
- [Roadmap da metodologia em 7 etapas](docs/ROADMAP.md)
- [Epic #69 — o que foi feito e o que falta](docs/EPIC-69-STATUS.md)
- [Extraibilidade: o que o modelo enxerga na planta](docs/EXTRAIBILIDADE.md)
- [Dataset de validação](dataset/README.md)

## Pré-requisitos

- **Node.js 22** (versão usada na pipeline de CI — `.github/workflows/ci.yml`) e **npm 10+**.
- Uma chave de API do **Google Gemini** ([aistudio.google.com/apikey](https://aistudio.google.com/apikey)) para usar o fluxo de extração (`/api/extract`).
- Um projeto **Supabase** ([supabase.com/dashboard](https://supabase.com/dashboard)) — provisionado para funcionalidades das próximas fases (histórico de projetos); não é consumido pelo fluxo de extração/cálculo do MVP atual.

## Instalação

1. Clone o repositório e entre na pasta do projeto.
2. Instale as dependências:
   ```
   npm install
   ```
3. Copie o arquivo de variáveis de ambiente:
   ```
   cp .env.example .env.local
   ```
4. Preencha as variáveis em `.env.local` (veja [Variáveis de ambiente](#variáveis-de-ambiente) abaixo).
5. Rode o servidor de desenvolvimento:
   ```
   npm run dev
   ```
6. Acesse [http://localhost:3000](http://localhost:3000).

> Sem uma `GEMINI_API_KEY` válida a aplicação sobe normalmente, mas o upload de PDF falha ao chamar `/api/extract`. Os demais scripts (`lint`, `test`, `build`) não exigem chaves reais.

## Scripts disponíveis

| Script                    | Descrição                                                           |
| ------------------------- | ------------------------------------------------------------------- |
| `npm run dev`             | Sobe o servidor de desenvolvimento (Next.js).                       |
| `npm run build`           | Gera o build de produção.                                           |
| `npm run start`           | Serve o build de produção (requer `build` antes).                   |
| `npm run lint`            | Roda o ESLint.                                                      |
| `npm run format`          | Formata o código com Prettier.                                      |
| `npm run format:check`    | Verifica formatação sem alterar arquivos.                           |
| `npm run test`            | Roda a suíte de testes (Vitest) uma vez.                            |
| `npm run test:watch`      | Roda os testes em modo watch.                                       |
| `npm run test:e2e`        | Roda os testes end-to-end (Playwright).                             |
| `npm run validar:dataset` | Mede a acurácia contra o [dataset de validação](dataset/README.md). |

`validar:dataset` aceita `--sem-ia` (pula a extração e mede só os índices de
composição) e `--incluir-exemplo` (inclui o projeto de exemplo na varredura).

## Variáveis de ambiente

1. Copie `.env.example` para `.env.local`:
   ```
   cp .env.example .env.local
   ```
2. Preencha as variáveis:
   - `GEMINI_API_KEY` — chave da API do Google Gemini, obtida em [aistudio.google.com/apikey](https://aistudio.google.com/apikey). Usada apenas no servidor.
   - `GEMINI_MODEL` — opcional. Nome do modelo usado na extração; se ausente ou vazio, cai no padrão definido em `src/lib/ia/client.ts`. Existe para permitir trocar de modelo sem alterar código quando o Google descontinua uma versão.
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` — encontradas em Settings → API do projeto no [painel do Supabase](https://supabase.com/dashboard).
   - `SUPABASE_SERVICE_ROLE_KEY` — mesma tela do Supabase; uso restrito a código de servidor.
3. Nunca commite `.env.local` (já está no `.gitignore`) nem prefixe segredos com `NEXT_PUBLIC_`, pois esse prefixo expõe a variável ao browser.

---

# Product Requirements Document (PRD) – QuantIA

**Status:** MVP (Fase 1)
**Data:** Agosto de 2026

## 1. Visão Geral do Produto

O **QuantIA** é uma plataforma SaaS projetada para automatizar o processo de levantamento quantitativo de materiais na construção civil. Através da leitura de projetos arquitetônicos em formato PDF, a ferramenta extrai dados geométricos utilizando Inteligência Artificial (Visão Computacional e Processamento de Linguagem Natural) e aplica um motor de cálculo determinístico para gerar a lista de materiais necessários.

> **A Premissa Principal da Arquitetura**
> Para garantir precisão absoluta e rastreabilidade profissional, a IA é restrita ao papel de _leitora e extratora de dados_. Os cálculos matemáticos e a aplicação de índices de consumo são realizados exclusivamente por um motor lógico (código puro), prevenindo alucinações e garantindo que o usuário possa auditar as contas.

### 1.1. Problema

O processo de levantamento quantitativo (takeoff) feito manualmente por arquitetos, engenheiros e orçamentistas é lento, repetitivo e altamente suscetível a erros humanos. Profissionais perdem horas escalonando desenhos em PDF e planilhando áreas para extrair listas de materiais. Softwares BIM resolvem o problema, mas a adoção ainda não é universal, e o formato de entrega padrão no mercado continua sendo a planta baixa bidimensional em PDF.

### 1.2. Solução Proposta

Um aplicativo web interativo onde o usuário faz o upload de uma planta baixa em PDF e recebe, em poucos minutos, uma tabela quantitativa dos materiais necessários para a execução, começando pelo escopo de acabamentos (pisos e revestimentos). O diferencial é a interface de "Memória de Cálculo", que detalha a origem de cada número.

---

## 2. Escopo do Produto (Roadmap)

O desenvolvimento será fatiado para validar a tecnologia e gerar valor progressivamente. O foco deste PRD é detalhar a **Fase 1 (MVP)**.

- **Fase 1: MVP - Pisos e Acabamentos (Foco Atual)**
  Validação da arquitetura base (IA + Motor de Cálculo). Extração de ambientes e cálculo estrito de pisos (porcelanato), argamassa colante e rejunte.
- **Fase 2: Alvenaria e Paredes (Próximo Passo)**
  Expansão do escopo de extração para incluir comprimentos de paredes, descontos de esquadrias (portas e janelas) e cálculo de blocos, cimento, areia e reboco.
- **Fase 3: Base Personalizada e Banco de Dados**
  Integração de banco de dados para salvar históricos de projetos, relatórios exportáveis e personalização das bases de composição de materiais pelo próprio usuário.

---

## 3. Funcionalidades da Fase 1 (MVP)

Nesta seção, detalhamos as funcionalidades que devem estar prontas na primeira versão do software.

### 3.1. Upload e Ingestão de PDF

- **Área de Dropzone:** Interface _Drag & Drop_ para upload de um (1) arquivo PDF.
- **Validação de Arquivo:** O sistema deve aceitar apenas a extensão `.pdf` e limitar o tamanho do arquivo a 10MB.
- **Feedback Visual:** Exibir estado de carregamento e processamento ("Enviando projeto...", "Analisando ambientes...", "Calculando materiais...").

### 3.2. Agente Extrator (Integração IA - Gemini)

A aplicação fará uma requisição à API do Google Gemini, enviando o arquivo e um prompt rígido no backend.

- **Objetivo:** Identificar nomes de ambientes e suas respectivas áreas (m²) textualmente indicadas no desenho.
- **Controle de Saída (Structured Output):** O agente está proibido de responder em texto livre. O _Output Schema_ deve forçar um JSON no formato:

```json
{
  "ambientes": [
    {
      "nome": "string",
      "area_m2": "number",
      "tipo_acabamento_informado": "string | null"
    }
  ]
}
```

### 3.3. Motor Matemático de Cálculo (Determinístico)

Módulo de código rodando no servidor responsável por transformar a geometria em materiais comerciais. Para a Fase 1, o banco de composições será em _hardcode_ (variáveis constantes).

- **Regra de Perda:** Aplicação de 8% de perda padrão sobre a soma da área bruta. (Fórmula: Área Total × 1,08).
- **Cálculo de Argamassa Colante (ACIII):** Consumo fixado em 5 kg / m².
- **Cálculo de Rejunte:** Consumo fixado em 0,5 kg / m².

### 3.4. Interface de Resultados (Dashboard)

- **Visão Geral:** Exibição do total de área extraída com sucesso.
- **Tabela Quantitativa:** Tabela contendo Colunas: Material, Quantidade Total, Unidade de Medida (m², kg).
- **Memória de Cálculo (Crucial):** Botão expansível em cada linha da tabela (ou modal) que mostra exatamente a equação.
- _Exemplo: "Soma das áreas (Sala 24m² + Quarto 12m²) = 36m². + 8% de perda = 38,88m² de Piso."_

### 3.5. Agente Auditor (Consistência)

- **Identificação de Falhas:** Regra que varre o JSON extraído verificando se algum ambiente importante veio sem área (ex: "Banheiro - área null"). Se sim, exibe um _Warning_ na interface solicitando que o usuário verifique a planta.

---

## 4. Arquitetura e Stack Tecnológica

### 4.1. Tecnologias Recomendadas

| Camada                      | Tecnologia                                 | Motivo da Escolha                                                                                                                     |
| --------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Front-end (UI/UX)**       | Next.js (React) + Tailwind CSS + shadcn/ui | Performance, facilidade de criar componentes limpos e suporte nativo a rotas de API.                                                  |
| **Back-end (API)**          | Next.js API Routes (Node.js/TypeScript)    | Unifica front e back, simplificando o deploy inicial e o parse dos cálculos matemáticos.                                              |
| **Inteligência Artificial** | Google Gen AI SDK (Gemini 1.5)             | Melhor suporte nativo no mercado para interpretação multimodal de PDFs e forçamento de JSON.                                          |
| **Banco de Dados**          | Supabase (PostgreSQL)                      | BaaS excelente para autenticação futura, armazenamento de PDFs e tabelas de projetos. (Ideal começar a preparar agora para a Fase 2). |

### 4.2. Fluxo de Dados (System Flow)

1. Usuário faz upload de `projeto.pdf` via navegador.
2. Front-end envia arquivo para a rota `/api/extract` no backend Next.js.
3. Backend formata a requisição e envia via SDK para o Gemini solicitando saída JSON.
4. Backend recebe JSON, valida a estrutura e passa os dados para a função de cálculo.
5. O Motor Matemático realiza as multiplicações e cria o objeto com resultados finais e a memória de cálculo.
6. Backend devolve o payload completo para o Front-end.
7. Front-end renderiza tabelas e alertas para o usuário.

---

## 5. Critérios de Aceite (Definition of Done)

A Fase 1 será considerada concluída e pronta para uso real quando:

- Um usuário conseguir carregar uma planta baixa e receber o cálculo estruturado do piso.
- O cálculo matemático for exato (se a IA errar a leitura da área, a matemática subjacente deve estar perfeitamente certa com os dados que recebeu).
- A "Memória de Cálculo" for visível, clara e coerente.
- A aplicação lidar com falhas de forma inteligente (ex: PDF em branco ou ilegível não quebra o app, mas exibe uma mensagem de erro amigável).
