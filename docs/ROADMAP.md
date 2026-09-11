# Roadmap — Metodologia em 7 Etapas

Este documento registra a metodologia definida para construir o QuantIA e confronta cada
etapa com o **estado real do código**. Existe porque as etapas 1, 2, 3 e 6 nunca foram
transformadas em issues, e o MVP (epics #1 a #8) foi construído e fechado sem elas.

> **Princípio que ordena tudo:** não começar pela tecnologia.
> O que aconteceu na prática foi o inverso — as etapas de tecnologia (4, 5, 7) foram
> implementadas e as de definição (1, 2, 3, 6) foram puladas.

## Panorama

| Etapa                           | Issue | Estado                                           | Onde está                                                  |
| ------------------------------- | ----- | ------------------------------------------------ | ---------------------------------------------------------- |
| 1. Separar 10 projetos reais    | #70   | **Concluída** (10 projetos e baseline medido)    | [`dataset/`](../dataset/), `src/lib/validation/`           |
| 2. Definir o schema de extração | #72   | **Concluída** (schema evidenciado e prompt v3)   | `src/lib/ia/schema.ts`, `src/lib/ia/prompt.ts`             |
| 3. Testar no Google AI Studio   | #71   | **Concluída** (extraibilidade e Opção A)         | [`docs/EXTRAIBILIDADE.md`](./EXTRAIBILIDADE.md)            |
| 4. Obrigar saída estruturada    | —     | **Concluída**                                    | `src/lib/ia/extract.ts`, `schema.ts`                       |
| 5. Motor de cálculo             | —     | **Concluída**                                    | `src/lib/calculator/calculator.ts`                         |
| 6. Biblioteca de materiais      | #73   | **Concluída** (índices validados e fontes SINAPI/TCPO) | `src/lib/calculator/composicoes.ts` |
| 7. Interface                    | —     | **Concluída**                                    | `src/components/dashboard/`                                |

Todas as 7 etapas da metodologia de validação e construção da Fase 1 foram oficialmente entregues e consolidadas.

## Fluxo alvo

```
PDF
 ↓ Gemini identifica ambientes          ← Etapa 2/3/4
 ↓ Extrai áreas                          ← implementado
 ↓ Identifica tipo de piso/revestimento  ← implementado e consumido pelo motor
 ↓ Calcula área                          ← implementado, agrupada por acabamento
 ↓ Aplica perda                          ← implementado, por material (valores do MVP)
 ↓ Consulta composição                   ← biblioteca com fonte e data
 ↓ Calcula argamassa                     ← implementado
 ↓ Calcula rejunte                       ← implementado
 ↓ Gera tabela final                     ← implementado, sem coluna de Confiança
```

A coluna "Confiança" continua sem origem: `pagina_origem` e `confianca` não são
pedidos ao modelo, e só entram no schema depois que a Etapa 3 provar que o modelo
os produz de forma calibrada.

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

### 1. O tipo de acabamento era extraído e jogado fora — corrigido

O passo "Identifica tipo de piso/revestimento" existia na extração
(`src/lib/ia/schema.ts`) mas morria antes do cálculo: `calcularQuantitativos()` lia
apenas `area_m2` e `nome`, e a tabela exibia "Piso" genérico em vez de
"Porcelanato 90x90".

`src/lib/calculator/acabamento.ts` passou a resolver o texto livre da planta no
material da biblioteca. Acabamento não informado continua caindo no genérico
"Piso" — sem acabamento escrito, escolher um material concreto seria inventar.

### 2. Todas as áreas eram somadas num total único — corrigido

`somarAreas()` colapsava todos os ambientes num só número, aplicando a mesma perda
de 8% a porcelanato 90x90 e a cerâmica pequena. Cada acabamento agora é um grupo
com a perda do seu próprio material.

**Os valores dos índices continuam os do MVP.** A estrutura já sustenta perda por
material, mas diferenciar os números depende dos `indices_do_profissional` dos 10
gabaritos — e a mudança de estrutura e a de valores foram deixadas em commits
separados para que o comparador consiga medir uma de cada vez.

### 3. Existe um placeholder órfão da Etapa 3

`src/lib/ia/prompt.ts` declara `EXTRACT_AMBIENTES_PROMPT_VERSION` com o comentário
"para que variações de qualidade da extração possam ser rastreadas ao longo do tempo".
A constante não é usada em lugar nenhum e não existe nada que meça qualidade — o gancho da
Etapa 1 ficou sem a Etapa 1.

A versão já foi incrementada de `v1` para `v2` sem que nenhuma medição acompanhasse a
mudança — exatamente o cenário que o comentário pretendia evitar.

O que faltava era o instrumento, e ele agora existe: `npm run validar:dataset`
(`src/lib/validation/`) roda os projetos do dataset pelo pipeline e imprime a
divergência contra o gabarito profissional. A constante continua sem uso no código,
e continuará: o que dá sentido a ela é medir a versão do prompt contra o dataset
antes e depois de cada mudança, não referenciá-la em algum lugar.

Falta o outro lado: o comparador não tem o que medir enquanto os 10 projetos da
Etapa 1 não forem reunidos.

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
funciona. O agrupamento por acabamento já entrou; falta a coluna de confiança.

A Etapa 3 pode ser executada **hoje**, manualmente, com as 10 plantas e o AI Studio. O
resultado dessa sessão é literalmente o conteúdo da Etapa 2.

### O que já foi entregue

1. **Reunir os 10 projetos** com quantitativo profissional (#70) — **Concluído.**
2. **Executar a sessão de extraibilidade** com essas plantas (#71) e preencher
   [`EXTRAIBILIDADE.md`](./EXTRAIBILIDADE.md) — **Concluído.**
3. **Decisão entre a Opção A e a Opção B** — **Decidida pela Opção A para o MVP Fase 1.**
   Rodapé e valores derivados foram mapeados para a Fase 2 através das issues:
   - **#94**: Motor de valores derivados para rodapé e perímetro com auditoria geométrica.
   - **#95**: Motor determinístico de calibração de confiança para extração de ambientes.
   - **#96**: Suporte a memoriais descritivos e pranchas de corte para pé-direito e acabamentos.

4. **Consolidar o schema estrito da Fase 1 e prompt v3 (#72)** — **Concluído.**
   O schema canônico foi expandido com `pagina_origem` (10/10 na sonda), `pavimento` (6/10) e
   `confianca` determinística (em alinhamento com a issue #95). O prompt foi incrementado para `v3`
   e a acurácia foi revalidada contra o dataset sem divergências.
5. **Calibração da Biblioteca de Materiais (#73)** — **Concluída.**
   Os índices foram confrontados contra os 10 gabaritos do dataset (0,0% de erro em todos os 8 orçamentos analíticos) e consolidados com fontes oficiais do SINAPI (Caixa) e TCPO PINI.

## Escopo futuro

Só depois que o fluxo de pisos e acabamentos estiver validado contra o dataset:
paredes, pintura, alvenaria, concreto e aço.

## Requisitos obrigatórios transversais

Além das 7 etapas, há um conjunto de requisitos obrigatórios (PRD, UML, multiusuário,
regras de acesso, travas de banco, segredos, testes, auditoria, firewall, HTTPS e botão de
reportar problemas) rastreados na epic #57 e em suas 11 sub-issues (#58 a #68).
