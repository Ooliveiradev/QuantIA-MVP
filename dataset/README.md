# Dataset de Validação

Conjunto de **10 projetos arquitetônicos reais**, cada um acompanhado do quantitativo
levantado por um profissional. É o instrumento de medida do QuantIA: sem ele não há
como afirmar que a extração está correta, apenas que ela não quebra.

Corresponde à **Etapa 1** do roadmap (ver [`docs/ROADMAP.md`](../docs/ROADMAP.md)).

## Estrutura

```
dataset/
└── projetos/
    ├── _exemplo/              # modelo de referência (não conta como um dos 10)
    │   ├── gabarito.json
    │   └── origem.md
    ├── 01-<slug-do-projeto>/
    │   ├── planta.pdf         # não versionado (ver "Privacidade")
    │   ├── gabarito.json      # o quantitativo do profissional
    │   └── origem.md          # procedência, autor e critérios adotados
    ├── 02-.../
    └── ... até 10
```

Uma pasta por projeto — em vez de `plantas/` e `gabaritos/` separados — para que o par
planta + gabarito nunca dessincronize, e para acomodar material extra do orçamentista
(planilha original, anotações, pranchas complementares).

## Como preencher o `gabarito.json`

O formato espelha deliberadamente os tipos canônicos do código, para que o gabarito entre
direto num comparador sem conversão:

| Campo         | Tipo no código                                                         |
| ------------- | ---------------------------------------------------------------------- |
| `ambientes[]` | `Ambiente` — [`src/types/extraction.ts`](../src/types/extraction.ts)   |
| `resultado`   | `ResultadoCalculo` — [`src/types/calculo.ts`](../src/types/calculo.ts) |

### O campo `indices_do_profissional` é obrigatório

Sem ele o dataset não serve. As constantes do QuantIA são 8% de perda, 5 kg/m² de argamassa
e 0,5 kg/m² de rejunte ([`src/lib/calculator/composicoes.ts`](../src/lib/calculator/composicoes.ts)).
Se o orçamentista usou 10% e 4,5 kg/m², o quantitativo final diverge **mesmo com a IA lendo a
planta perfeitamente** — e o erro seria atribuído ao extrator, quando na verdade é da tabela
de composição.

Registrando os índices que o profissional realmente usou, separam-se as duas fontes de erro:

- **Erro de leitura (IA)** — ambientes e áreas extraídos × ambientes e áreas do gabarito.
  Mede o Agente Extrator.
- **Erro de composição (constantes)** — índices do QuantIA × índices do profissional.
  Mede a biblioteca de materiais.

Essa separação é a premissa arquitetural do PRD ("a IA lê, o código calcula") transformada
em métrica.

### Valores lidos × valores derivados

Registre em `origem.md` quando um número do gabarito **não estava escrito na planta** e o
profissional o obteve por medição, escala ou cotas. O prompt atual proíbe explicitamente a IA
de estimar a partir da escala do desenho, então esses casos são divergências esperadas — não
falhas de extração.

## Como rodar o comparador

```bash
npm run validar:dataset                          # roda as plantas pelo Gemini
npm run validar:dataset -- --sem-ia              # só o eixo de composição
npm run validar:dataset -- --incluir-exemplo     # inclui _exemplo na varredura
```

O comparador (`src/lib/validation/`) varre `dataset/projetos/`, lê cada
`gabarito.json`, envia o `planta.pdf` correspondente ao pipeline e imprime a tabela
de divergência dos dois eixos, terminando na linha de base agregada.

Sem `GEMINI_API_KEY`, ou sem `planta.pdf`, a extração é pulada e o projeto aparece
como **não medido** — nunca como acurácia zero. Um projeto que ninguém tentou ler
não é um projeto lido errado, e confundir os dois publicaria uma acurácia
catastrófica onde não houve medição.

O **eixo de composição roda sempre**, porque depende só do gabarito. É o que torna
o comparador útil desde o primeiro projeto cadastrado, antes de os 10 estarem
reunidos.

## Privacidade

Os PDFs **não são versionados** (`dataset/**/*.pdf` está no `.gitignore`). Plantas costumam
trazer nome de cliente, endereço e dados do responsável técnico no carimbo. Os PDFs vivem
apenas na máquina local; o que vai para o repositório é o gabarito e a procedência.

Antes de incluir um projeto, confirme que há autorização de uso e registre-a em `origem.md`.

## Critério de conclusão da Etapa 1

- [ ] 10 projetos arquitetônicos distintos entre si (tipologia, porte, escritório de origem)
- [ ] Cada um com quantitativo elaborado por profissional
- [ ] Cada um com `gabarito.json` preenchido, incluindo `indices_do_profissional`
- [ ] Cada um com `origem.md` registrando autorização de uso
