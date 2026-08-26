# Roadmap — Metodologia em 7 Etapas

Este documento registra a metodologia definida para construir o QuantIA e confronta cada
etapa com o **estado real do código**. Existe porque as etapas 1, 2, 3 e 6 nunca foram
transformadas em issues, e o MVP (epics #1 a #8) foi construído e fechado sem elas.

> **Princípio que ordena tudo:** não começar pela tecnologia.
> O que aconteceu na prática foi o inverso — as etapas de tecnologia (4, 5, 7) foram
> implementadas e as de definição (1, 2, 3, 6) foram puladas.

## Panorama

| Etapa                           | Issue | Estado                           | Onde está                                           |
| ------------------------------- | ----- | -------------------------------- | --------------------------------------------------- |
| 1. Separar 10 projetos reais    | #70   | **Não iniciada**                 | [`dataset/`](../dataset/) (estrutura criada, vazia) |
| 2. Definir o schema de extração | #72   | **~15%** — 3 campos de 12+       | `src/lib/ia/schema.ts`                              |
| 3. Testar no Google AI Studio   | #71   | **Sem registro**                 | —                                                   |
| 4. Obrigar saída estruturada    | —     | **Concluída**                    | `src/lib/ia/extract.ts`, `schema.ts`                |
| 5. Motor de cálculo             | —     | **Concluída**                    | `src/lib/calculator/calculator.ts`                  |
| 6. Biblioteca de materiais      | #73   | **~20%** — 3 constantes soltas   | `src/lib/calculator/composicoes.ts`                 |
| 7. Interface                    | —     | **Concluída, menos "Confiança"** | `src/components/dashboard/`                         |

## Fluxo alvo

```
PDF
 ↓ Gemini identifica ambientes          ← Etapa 2/3/4
 ↓ Extrai áreas                          ← implementado
 ↓ Identifica tipo de piso/revestimento  ← extraído, mas DESCARTADO pelo motor
 ↓ Calcula área                          ← implementado
 ↓ Aplica perda                          ← implementado (8% global)
 ↓ Consulta composição                   ← Etapa 6 (constantes soltas)
 ↓ Calcula argamassa                     ← implementado
 ↓ Calcula rejunte                       ← implementado
 ↓ Gera tabela final                     ← implementado, sem coluna de Confiança
```

## A decisão pendente: valor lido × valor derivado

O prompt em `src/lib/ia/prompt.ts` já implementa a disciplina antialucinação:

> "Nunca calcule ou estime a área a partir da escala do desenho — utilize somente valores
> explicitamente escritos."

Essa regra é o que impede a IA de inventar números. Mas ela **inviabiliza a linha "Rodapé"**
do fluxo alvo: rodapé sai do perímetro, e perímetro quase nunca vem escrito numa planta baixa
— área vem ("12,50 m²"), perímetro não. Só se chega nele derivando das cotas ou da escala, que
é exatamente o que a regra proíbe. Não por acaso, `perimetro` não aparece em nenhum arquivo do
projeto, e a tabela alvo tem 4 linhas enquanto o sistema produz 3.

A mesma tensão vale para pé-direito, paredes e esquadrias (Etapa 2). É uma decisão de projeto,
não um defeito:

- **Opção A** — rodapé e derivados saem do escopo da Fase 1.
- **Opção B** — criar uma segunda classe de dado, _valor derivado_, com nível de confiança
  próprio, marcado como tal na memória de cálculo.

A coluna **Confiança** da interface alvo existe justamente para sustentar a Opção B:
_valor lido_ (confiança alta) × _valor derivado_ (confiança explícita e auditável).

## Divergências conhecidas entre o alvo e o código

### 1. O tipo de acabamento é extraído e jogado fora

O passo "Identifica tipo de piso/revestimento" existe na extração (`src/lib/ia/schema.ts`)
mas morre antes do cálculo: `calcularQuantitativos()` lê apenas `area_m2` e `nome`.
O campo `tipo_acabamento_informado` não é referenciado uma única vez em
`src/lib/calculator/`. É por isso que a tabela exibe "Piso" genérico em vez de
"Porcelanato 90x90".

### 2. Todas as áreas são somadas num total único

`somarAreas()` colapsa todos os ambientes num só número. Porcelanato na sala e cerâmica no
banheiro entram na mesma pilha, com a mesma perda de 8%. O fluxo alvo pressupõe agrupamento
por tipo de acabamento — e a Etapa 6 está correta em prever `perda_padrao` **por material**,
já que porcelanato 90x90 tem perda muito maior que cerâmica pequena.

### 3. Existe um placeholder órfão da Etapa 3

`src/lib/ia/prompt.ts` declara `EXTRACT_AMBIENTES_PROMPT_VERSION` com o comentário
"para que variações de qualidade da extração possam ser rastreadas ao longo do tempo".
A constante não é usada em lugar nenhum e não existe nada que meça qualidade — o gancho da
Etapa 1 ficou sem a Etapa 1.

A versão já foi incrementada de `v1` para `v2` sem que nenhuma medição acompanhasse a
mudança — exatamente o cenário que o comentário pretendia evitar.

## Ordem recomendada

**1 → 3 → 2 → refazer 4 e 6.** Rastreado na epic #69.

Não começar pela Etapa 2, mesmo parecendo o passo natural: não é possível decidir o schema
antes de saber o que o modelo enxerga. Colocar `perimetro_m` no schema sem ter testado é
adivinhação — e é assim que se cria um campo que retorna `null` em 10 de 10 plantas.

1. **Etapa 1** entrega o instrumento de medida (10 plantas + gabarito profissional).
2. **Etapa 3** — no AI Studio, sem programar — revela campo a campo o que é extraível de
   verdade, incluindo página de origem e nível de confiança.
3. **Etapa 2** vira então um schema baseado em evidência, não em desejo.
4. **Etapas 4 e 6** se ajustam ao schema resultante.

As etapas 5 e 7 sobrevivem quase intactas: o motor é código puro e a memória de cálculo já
funciona. Ganham a coluna de confiança e o agrupamento por acabamento.

A Etapa 3 pode ser executada **hoje**, manualmente, com as 10 plantas e o AI Studio. O
resultado dessa sessão é literalmente o conteúdo da Etapa 2.

## Escopo futuro

Só depois que o fluxo de pisos e acabamentos estiver validado contra o dataset:
paredes, pintura, alvenaria, concreto e aço.

## Requisitos obrigatórios transversais

Além das 7 etapas, há um conjunto de requisitos obrigatórios (PRD, UML, multiusuário,
regras de acesso, travas de banco, segredos, testes, auditoria, firewall, HTTPS e botão de
reportar problemas) rastreados na epic #57 e em suas 11 sub-issues (#58 a #68).
