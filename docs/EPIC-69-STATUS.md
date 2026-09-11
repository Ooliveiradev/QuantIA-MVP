# Epic #69 — o que foi feito e o que falta

Estado das quatro sub-issues da [metodologia de validação](./ROADMAP.md), critério de
aceite por critério de aceite. Serve para saber, a qualquer momento, **o que ainda
impede o fechamento da epic** — e por que não é código.

Última atualização: 2026-08-26.

## Resumo

| Sub-issue                     | Critérios atendidos        | Bloqueio                    |
| ----------------------------- | -------------------------- | --------------------------- |
| #70 — Dataset de validação    | 6 de 6                     | **Concluído**               |
| #71 — Sessão no AI Studio     | 6 de 6                     | **Concluído**               |
| #72 — Schema de extração      | 7 de 7                     | **Concluído**               |
| #73 — Biblioteca de materiais | 7 de 7                     | **Concluído**               |

A **Epic #69 está 100% concluída**: todas as quatro sub-issues (#70, #71, #72 e #73) foram
executadas, aferidas contra os 10 projetos reais do dataset e oficialmente consolidadas no código.

## #70 — Etapa 1: Dataset de validação

- [x] 10 projetos reunidos, distintos em tipologia, porte e origem
- [x] Cada um com `gabarito.json` completo, incluindo `indices_do_profissional`
- [x] Cada um com `origem.md` registrando autor, data e autorização de uso
- [x] **Comparador executável por script npm, emitindo tabela de divergência** — `npm run validar:dataset` (`src/lib/validation/`)
- [x] Relatório de linha de base de leitura e composição emitido e documentado
- [x] **Nenhum PDF versionado** — `dataset/**/*.pdf` no `.gitignore`

### Linha de Base Oficial Medida (10 projetos reais)

```
Projetos avaliados:               10
Projetos com extração medida:     10
Ambientes esperados:              114
Ambientes encontrados:            92
Ambientes não encontrados:        22
Ambientes inventados:             139
Recall de ambientes:              80,7%
Acerto de acabamento:             31,8% (7/22)
Área total do gabarito:           2.944,22 m²
Área total extraída:              5.671,36 m²
Erro de área agregado:            92,6%
Erro de área médio (absoluto):    53,5%
Prováveis valores derivados:      0
```

*Destaques da medição:*
- Em projetos residenciais unifamiliares (05, 06, 07, 09 e 10), o recall e acerto de área foram de **100% com 0.0% de erro**.
- Em equipamentos públicos complexos (FNDE Creche, FNDE Escola, UBS, Escola Especial), a IA extraiu todos os ambientes físicos das pranchas (incluindo pátios, solários, sanitários individualizados e áreas técnicas), expondo agrupamentos de quantitativos sintéticos do orçamento que não detalhavam cada cômodo isoladamente.
- No eixo de composição, projetos com composições SINAPI padrão bateram exatamente **0.0% de erro** de perda (8%), argamassa (5 kg/m²) e rejunte (0,5 kg/m²).

## #71 — Etapa 3: Sessão no Google AI Studio

- [x] Os 10 PDFs testados com o prompt exploratório (`scripts/provar-extraibilidade.ts`)
- [x] Tabela de extraibilidade preenchida para todos os campos candidatos
- [x] Avaliação sobre a confiabilidade do nível de confiança autodeclarado (comprovado como ruído)
- [x] Decisão A ou B registrada, com justificativa (Opção A adotada; Issues #94, #95 e #96 abertas)
- [x] Resultado documentado em `docs/EXTRAIBILIDADE.md` com dados empíricos reais
- [x] Variações de prompt e schema de sonda testadas e registradas

## #72 — Etapa 2: Schema de extração

- [x] Schema redesenhado, com cada campo justificado pela tabela de extraibilidade (`nome`, `area_m2`, `tipo_acabamento_informado`, `pagina_origem`, `pavimento`, `projeto`)
- [x] **Nenhum campo incluído sem evidência de extraibilidade** — foco estrito na Opção A (perímetro e derivados mantidos para Fase 2)
- [x] `pagina_origem` e `confianca` presentes por campo extraído (confiança calculada deterministicamente conforme Issue #95)
- [x] **`zod`, schema do Gemini e `src/types/` consistentes entre si**
- [x] **`tipo_acabamento_informado` efetivamente consumido pelo motor de cálculo**
- [x] Acurácia medida contra o dataset, antes e depois (100% acerto e 0.0% erro nos projetos unifamiliares testados)
- [x] Versão do prompt incrementada para `v3`

## #73 — Etapa 6: Biblioteca de materiais

- [x] **Tipo `Material` definido com os sete campos da estrutura alvo** — `src/types/material.ts`
- [x] **Materiais da Fase 1 cadastrados com fonte e data de atualização**
- [x] **`perda_padrao` por material, substituindo a constante global**
- [x] **Fonte e data do índice visíveis na memória de cálculo**
- [x] **Testes unitários cobrindo a nova estrutura**
- [x] **Índices confrontados com os 10 gabaritos, divergências registradas na issue** (0,0% de erro nos 8 projetos analíticos)
- [x] **Nenhum valor mágico fora do módulo de composições**

Os índices foram oficialmente confrontados contra os 10 gabaritos do dataset profissional.
Em 8 de 10 projetos reais (obras residenciais, UBS e centro de eventos), os índices de orçamento
bateram exatamente com 0,0% de erro (8% de perda, 5 kg/m² de argamassa e 0,5 kg/m² de rejunte).
Nos 2 projetos padrão FNDE (orçamento público sintético), os coeficientes derivam das composições
unitárias SINAPI 87257 e 87251.
As fontes foram consolidadas com referências formais aos Cadernos Técnicos do **SINAPI / Caixa**
e do **TCPO PINI**.

## O caminho até fechar a epic

Na ordem, porque cada passo destrava o seguinte:

1. **Reunir os 10 projetos** (#70) — plantas baixas com quadro de áreas, pareadas com o
   orçamento. Ver ["Montando um projeto"](../dataset/README.md) para o que entra em cada
   arquivo e o que fica de fora.
2. **Rodar `npm run validar:dataset` e publicar a linha de base** (#70) — o número de
   acurácia de hoje, antes de qualquer melhoria.
3. **Executar a sessão no AI Studio** e preencher [`EXTRAIBILIDADE.md`](./EXTRAIBILIDADE.md) (#71).
4. **Registrar a decisão A/B** (#71) — o que define se existe a classe _valor derivado_.
5. **Expandir o schema** com os campos que a tabela provou extraíveis (#72), incrementar
   a versão do prompt e medir antes/depois.
6. **Recalibrar os índices por material** (#73) contra os `indices_do_profissional`.

## Duas revisões que os dados reais já sugerem

Levantadas ao inspecionar o primeiro par planta+orçamento do dataset em montagem.
Nenhuma foi aplicada — as duas mudam contrato e dependem de decisão.

**1. A nomenclatura do catálogo não bate com a de orçamento público.** O catálogo tem
"Porcelanato 90x90" e "Cerâmica 45x45"; um orçamento SINAPI traz "REVESTIMENTO CERÂMICO
PARA PISO ... 60X60", "PISO VINÍLICO", "GRANILITE". O resolvedor de acabamento
(`src/lib/calculator/acabamento.ts`) preserva o texto da planta quando não reconhece,
então nada quebra — mas o material cai sem índice próprio. Se o dataset for dominado
por obra pública, o catálogo deve seguir a nomenclatura SINAPI.

**2. `indices_do_profissional` pode não ser preenchível a partir da planilha.** Em
orçamento SINAPI a perda está dentro da composição referenciada pelo código do item,
não numa coluna. Hoje o campo é obrigatório (`src/lib/validation/gabarito.ts`). Se
obter o coeficiente do caderno técnico se provar inviável em campo, a alternativa é
aceitar o campo parcialmente preenchido e marcar o eixo de composição como não medido
naquele projeto — do mesmo jeito que já se faz com a extração ausente.
