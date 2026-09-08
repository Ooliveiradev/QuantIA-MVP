# Estrutura de Pastas e Convenções

Este documento define a organização de diretórios e as convenções de código do QuantIA. O objetivo é manter o projeto previsível conforme as próximas epics (Agente Extrator, Motor de Cálculo, Dashboard) forem implementadas.

## Estrutura de pastas

```
src/
  app/                    # Next.js App Router: rotas, layouts e páginas
    api/
      extract/            # Rota /api/extract (Agente Extrator - Epic #3)
        route.ts
  components/
    ui/                   # Componentes shadcn/ui (gerados via CLI, evitar edição manual)
    upload/               # Componentes do fluxo de upload/dropzone (Epic #2)
    dashboard/            # Componentes do dashboard de resultados (Epic #5)
  lib/
    ia/                   # Integração com o Gemini: client, prompts, schema (Epic #3)
    calculator/           # Motor de cálculo determinístico (Epic #4)
    auditor/              # Agente Auditor de consistência (Epic #6)
    validation/           # Comparador do dataset de validação (issue #70)
    supabase/             # Client Supabase (Epic #1, issue #13)
    texto.ts              # Normalização de texto vindo da planta
    utils.ts              # Utilitários genéricos (gerado pelo shadcn/ui)
  types/                  # Tipos e interfaces compartilhados entre camadas
scripts/                  # Executáveis de linha de comando (rodados via tsx)
dataset/                  # Dataset de validação: gabaritos profissionais (issue #70)
docs/                     # Documentação técnica do projeto
public/                   # Assets estáticos
```

Pastas listadas acima que ainda não existem no repositório serão criadas organicamente pelas issues que as introduzem — não criamos diretórios vazios como placeholder.

### Por que separar `lib/ia` e `lib/calculator`

A premissa arquitetural do PRD é que a IA apenas lê/extrai dados; quem calcula é código determinístico. Manter esses dois domínios em pastas distintas dentro de `lib/` torna essa fronteira explícita no código, não só na documentação.

## Convenções de nomenclatura

| Item                             | Convenção                                                 | Exemplo                                                  |
| -------------------------------- | --------------------------------------------------------- | -------------------------------------------------------- |
| Arquivos de componente           | kebab-case, export em PascalCase                          | `upload-dropzone.tsx` → `export function UploadDropzone` |
| Rotas de API (App Router)        | kebab-case                                                | `app/api/extract/route.ts`                               |
| Funções e variáveis              | camelCase                                                 | `calcularPerda()`                                        |
| Tipos e interfaces               | PascalCase                                                | `type Ambiente`, `interface ResultadoCalculo`            |
| Constantes verdadeiramente fixas | UPPER_SNAKE_CASE                                          | `PERCENTUAL_PERDA = 0.08`                                |
| Arquivos de teste                | ao lado do arquivo testado, sufixo `.test.ts`/`.test.tsx` | `calculator.test.ts`                                     |

## Import alias

Use sempre o alias `@/*` (configurado em `tsconfig.json`) para imports internos, em vez de caminhos relativos longos (`../../../lib/utils`).

## Server vs. Client Components

Por padrão, componentes em `src/app` e `src/components` são Server Components (RSC). Marque `"use client"` apenas nos componentes que realmente precisam de interatividade/estado no browser (ex: dropzone de upload, tabela expansível de memória de cálculo).

## Ícones

O projeto usa **apenas** o [Material Symbols](https://fonts.google.com/icons) (Google) como biblioteca de ícones, para manter o design padronizado. `lucide-react` (padrão do shadcn/ui) não é usado.

- Sempre renderize ícones através do componente `<Icon name="..." />` (`src/components/ui/icon.tsx`), nunca importando a fonte/CSS diretamente.
- `name` é o nome do ícone no [catálogo do Material Symbols](https://fonts.google.com/icons) (ex: `home`, `check_circle`, `upload_file`).
- Se um componente gerado via `npx shadcn add` vier com ícones de `lucide-react`, troque manualmente os imports para `<Icon />` antes de commitar — o CLI do shadcn não tem suporte nativo ao Material Symbols.

## Gestão de segredos

Nenhuma credencial entra no código. As chaves são lidas de variáveis de ambiente, `.env*` está no `.gitignore` e o CI barra o que escapar (ver [`SECURITY.md`](./SECURITY.md)).

### Adicionar uma variável de ambiente

1. Declare-a em `.env.example`, **sem valor**, com um comentário dizendo para que serve e onde obter.
2. Decida o prefixo pela pergunta: _este valor pode ser lido por qualquer visitante do site?_
   - **Sim** — pode levar `NEXT_PUBLIC_`, e o nome precisa entrar na lista `PUBLIC_ENV_ALLOWLIST` em `eslint.config.mjs`. Sem isso o lint falha: publicar é uma decisão explícita, não um efeito colateral do prefixo.
   - **Não** — sem prefixo, e o módulo que a lê importa `server-only` para que qualquer import a partir do browser quebre o build.
3. Cadastre o valor real no painel da plataforma de deploy, nunca em arquivo versionado.

O prefixo `NEXT_PUBLIC_` faz o Next substituir a leitura pelo valor literal durante o build. O valor passa a estar no JavaScript servido ao browser — não há como despublicá-lo depois, só rotacioná-lo.

### O que nunca pode ser `NEXT_PUBLIC_`

`GEMINI_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY`. A primeira gasta cota paga do projeto; a segunda ignora Row Level Security e dá acesso irrestrito ao banco.

`NEXT_PUBLIC_SUPABASE_ANON_KEY` é a exceção legítima: a chave anônima é pública por definição e o que a limita é a RLS do banco, não o sigilo dela.

### Rotação de uma chave vazada

Uma chave que entrou no histórico do git está comprometida — apagar o arquivo num commit posterior não a remove dos commits anteriores, e o repositório pode já ter sido clonado. O único desfecho é rotacionar:

1. **Revogue primeiro, investigue depois.** Enquanto a chave antiga vive, o vazamento é explorável.
   - Gemini: [AI Studio](https://aistudio.google.com/apikey) — apague a chave e gere outra.
   - Supabase: painel do projeto → _Settings_ → _API Keys_ → rotacione a service role key.
2. Publique a chave nova nas variáveis de ambiente da plataforma de deploy e refaça o deploy.
3. Atualize o `.env.local` de cada pessoa da equipe.
4. Remova a ocorrência do código, para o CI voltar a passar.
5. Revise o uso da chave antiga no painel do provedor, procurando consumo que não seja da aplicação.
6. Registre o incidente na issue correspondente: quando vazou, por qual caminho e o que impede a repetição.

Reescrever o histórico (`git filter-repo`) é opcional e só faz sentido depois da rotação — a chave já revogada não vale nada, e a reescrita quebra todos os clones existentes.

## Verificações Obrigatórias Pré-Merge

Antes de qualquer merge para a `main`, abertura ou fechamento de Pull Requests, devem ser executados e aprovados os seguintes comandos:

1. **Testes Unitários**: `npm test` (100% de aprovação no Vitest)
2. **Linter**: `npm run lint` (zero erros no ESLint)
3. **React Doctor**: `npm run doctor` (diagnóstico de saúde e padrões React)
4. **Build de Produção**: `npm run build` (compilação estrita do Next.js)
5. **Varredura de Segredos**: `npm run security:bundle` (zero credenciais no bundle público)

## Proteção da Branch Principal (`main`)

A branch `main` é protegida via GitHub Ruleset:
- **Exclusão bloqueada**: a branch não pode ser deletada.
- **Force push bloqueado**: reescrita de histórico via `git push --force` é proibida.
- **Status checks obrigatórios**: `lint-and-build`, `react-doctor`, `Varredura de segredos (gitleaks)` e `e2e` devem passar no CI antes de qualquer merge.
- **Pull Request obrigatório**: alterações entram via PR com resolução de conversas/threads.


