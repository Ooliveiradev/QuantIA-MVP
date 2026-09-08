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

## Montando um projeto a partir dos arquivos reais

O `gabarito.json` **não é a planilha convertida**. Ele tem duas fontes distintas, e
confundi-las é o erro que inutiliza um projeto do dataset:

| Campo do `gabarito.json`               | De onde vem                                               |
| -------------------------------------- | --------------------------------------------------------- |
| `ambientes[]` (nome, área, acabamento) | Quadro de áreas da **planta**, conferido por profissional |
| `resultado.itens[]`                    | A **planilha** de orçamento                               |
| `indices_do_profissional`              | A composição usada por trás das quantidades               |

### O `planta.pdf`

Um arquivo por pasta, com esse nome exato — é o que o comparador lê e o que o
produto aceita (um PDF, até 10MB, ver `src/lib/upload/validation.ts`).

Inclua as **plantas baixas de todos os pavimentos** e o quadro/legenda de
acabamentos. O prompt já foi escrito para isso: manda considerar "todos os
pavimentos e pranchas presentes no documento" e contar ambiente repetido uma vez só.

Deixe de fora cortes, fachadas, situação, implantação e **pranchas de ampliação**.
Nenhuma alimenta pisos e acabamentos, e todas consomem os 10MB.

> **A prancha precisa ter quadro de áreas.** É o critério que decide se ela serve.
> Uma prancha de ampliação em escala 1:25 traz cotas (`0,80`, `0,53`) mas nenhuma
> área escrita — e o prompt proíbe estimar área a partir da escala. Numa prancha
> dessas o resultado correto da IA é `area_m2: null` em todos os ambientes, então
> ela não mede acurácia de leitura: mede a regra antialucinação, que já tem teste.

### A planilha de orçamento

Orçamento profissional vem **por serviço agregado**, não por ambiente: uma linha
"revestimento cerâmico para piso 60x60 — 348 m²" para a obra inteira, sem dizer
quanto disso é da sala. Por isso `ambientes[]` não sai da planilha — sai da planta.

Da planilha, use apenas a seção de pisos e acabamentos (num orçamento SINAPI,
tipicamente "SISTEMAS DE PISOS" → "PAVIMENTAÇÃO INTERNA"). Alvenaria, instalações,
estrutura e pavimentação externa são fora do escopo da Fase 1.

Ao transcrever para `resultado.itens[]`:

- **Contrapiso e regularização não entram.** São base, não acabamento final. O
  QuantIA quantifica o revestimento que o usuário vê.
- **Rodapé e soleira não entram em `itens[]`** — a unidade é metro linear, não m², e
  o QuantIA ainda não produz essa linha. Registre-os em `origem.md`: são a evidência
  direta de que o profissional derivou perímetro, que é a decisão pendente da #71.
- Se a planilha tiver várias abas (orçamento de referência precificado por UF, por
  exemplo), use a da UF da obra. As quantidades são as mesmas; só o preço muda.

### O `indices_do_profissional`

É o campo mais difícil de obter e o mais importante — sem ele o comparador não
separa erro de leitura de erro de composição.

Ele **quase nunca aparece como coluna**. Num orçamento SINAPI, a perda está dentro
da composição referenciada pelo código do item (`87257`, `87251`), não na planilha:
consulte o coeficiente no caderno técnico da composição e registre em `origem.md`
qual código e qual data-base foram usados.

Em planilha própria, a perda costuma estar embutida na fórmula da célula — um
`*1,10` escondido. Abra a célula, não só o valor exibido.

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
