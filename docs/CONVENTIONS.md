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
