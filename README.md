# QuantIA

[![CI](https://github.com/Ooliveiradev/QuantIA-MVP/actions/workflows/ci.yml/badge.svg)](https://github.com/Ooliveiradev/QuantIA-MVP/actions/workflows/ci.yml)

## Documentação

- [Documento de Requisitos do Produto (PRD)](docs/PRD.md)
- [Modelagem Arquitetural UML](docs/UML.md)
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

## Visão Geral do Produto

O **QuantIA** é uma plataforma SaaS projetada para automatizar e auditar o levantamento quantitativo de materiais (*material takeoff*) na construção civil a partir de plantas arquitetônicas em formato PDF.

### Premissa Fundamental da Arquitetura

> **A IA apenas lê; quem calcula é o código determinístico.**
>
> - O **Agente Extrator** (`src/lib/ia/`) lê visual e textualmente apenas os dados explicitamente escritos na prancha.
> - O **Motor de Cálculo** (`src/lib/calculator/`) executa 100% da matemática e aplica índices oficiais (SINAPI/TCPO) de forma auditável e sem alucinações.
> - O **Agente Auditor** (`src/lib/auditor/`) valida a consistência dos dados extraídos e alerta o usuário sobre eventuais ausências na prancha.

Para a especificação completa de requisitos de negócio, perfis de usuário, ciclo de vida de dados (LGPD), requisitos funcionais (`RF-xx`), não funcionais (`RNF-xx`) e métricas de acurácia, consulte o documento formal:

👉 **[Consulte o PRD Completo (docs/PRD.md)](docs/PRD.md)**

Para a modelagem visual do sistema (Casos de Uso, Classes, Entidade-Relacionamento com RLS, Sequência e Componentes), consulte:

👉 **[Consulte a Modelagem UML do Sistema (docs/UML.md)](docs/UML.md)**

