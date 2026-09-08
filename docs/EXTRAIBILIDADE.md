# Extraibilidade — o que o modelo enxerga numa planta baixa

Registro da **Etapa 3** do [roadmap](./ROADMAP.md), rastreada na issue #71.

> **Estado: não executada.** Este documento é o protocolo da sessão e o formulário
> do resultado, não o resultado. Nenhuma linha da tabela de extraibilidade foi
> preenchida ainda, porque a sessão depende dos 10 projetos da Etapa 1 (#70), que
> ainda não foram reunidos. **Nada aqui deve ser citado como evidência até que a
> coluna "Veredito" esteja preenchida com dados de plantas reais.**

## Por que esta etapa vem antes do schema

Não é possível decidir o schema antes de saber o que o modelo consegue enxergar.
Colocar `perimetro_m` no schema sem ter testado é adivinhação — é assim que se cria
um campo que retorna `null` em 10 de 10 plantas.

Há um indício de que a etapa foi sentida e pulada: `src/lib/ia/prompt.ts` declara
`EXTRACT_AMBIENTES_PROMPT_VERSION` com o comentário "para que variações de qualidade
da extração possam ser rastreadas ao longo do tempo". A versão já foi de `v1` para
`v2` sem que nenhuma medição acompanhasse a mudança — exatamente o cenário que o
comentário pretendia evitar.

Com o comparador da #70 (`npm run validar:dataset`) isso deixa de ser um problema
de disciplina e vira um número: toda mudança de prompt pode ser medida contra o
dataset, antes e depois.

## Como executar a sessão

Não exige programar. É uma sessão manual no [Google AI Studio](https://aistudio.google.com).

1. Reúna os 10 PDFs da Etapa 1 (#70). Sem eles a sessão mede um estilo de desenho,
   não a capacidade do modelo.
2. Use o mesmo modelo que o código usa (`src/lib/ia/client.ts`, hoje configurável
   por `GEMINI_MODEL`). Testar num modelo diferente do de produção invalida a
   conclusão.
3. Envie um PDF por vez com o prompt exploratório abaixo.
4. Preencha uma linha da tabela de extraibilidade por campo, por planta.
5. Registre as variações de prompt testadas, incluindo as que pioraram.

### Prompt exploratório de partida

```
Analise este projeto arquitetônico como um especialista em levantamento
quantitativo de obras. Identifique todas as plantas, escalas, cotas, ambientes,
áreas, portas, janelas e especificações de acabamento. Não faça estimativas
quando uma informação não estiver disponível. Para cada informação extraída,
informe a página de origem e o nível de confiança.
```

Duas exigências desse prompt **não existem** na implementação atual: página de
origem e nível de confiança não são pedidos ao modelo em `src/lib/ia/prompt.ts`. É
por isso que a coluna "Confiança" da interface alvo não tem como ser preenchida
hoje — não há de onde tirar o dado.

## Tabela de extraibilidade

Para cada campo, o veredito é um destes três:

- **Confiável** — extraído corretamente na grande maioria das plantas. Entra no schema.
- **Instável** — às vezes sim, às vezes não. Entra no schema apenas com `confianca`
  por campo, e o motor de cálculo precisa tratar o caso ausente.
- **Inexistente** — o dado não está escrito na planta. Não entra no schema; se for
  necessário ao produto, só existe como _valor derivado_ (ver decisão abaixo).

Preencha "Acertos" como `n/10`.

| Campo                 | Hipótese a testar                                  | Acertos | Veredito | Observações |
| --------------------- | -------------------------------------------------- | ------- | -------- | ----------- |
| Nome do ambiente      | Já funciona hoje                                   |         |          |             |
| Área em m²            | Já funciona hoje — vem escrita no quadro de áreas  |         |          |             |
| Perímetro             | Provavelmente não vem escrito. Bloqueia o "Rodapé" |         |          |             |
| Pavimentos            | O modelo separa pranchas por pavimento?            |         |          |             |
| Tipo de acabamento    | Extraído hoje, com que taxa de acerto?             |         |          |             |
| Paredes (comprimento) | Vem cotado ou precisa ser derivado?                |         |          |             |
| Portas e janelas      | O quadro de esquadrias é legível?                  |         |          |             |
| Pé-direito            | Aparece em corte, não em planta                    |         |          |             |
| Escala e cotas        | O modelo lê o carimbo?                             |         |          |             |
| Página de origem      | Consegue citar a prancha?                          |         |          |             |
| Nível de confiança    | A autoavaliação é calibrada ou é ruído?            |         |          |             |

### O nível de confiança autodeclarado é confiável?

Não basta o modelo devolver um número de confiança: é preciso saber se ele
corresponde à realidade. Um campo que vem marcado como "confiança alta" e está
errado é pior que um campo sem confiança nenhuma, porque desliga a conferência
humana justamente onde ela era necessária.

Confronte a confiança declarada com o acerto real medido contra o gabarito:

| Confiança declarada | Casos | Acertos | Taxa real |
| ------------------- | ----- | ------- | --------- |
| Alta                |       |         |           |
| Média               |       |         |           |
| Baixa               |       |         |           |

**Conclusão sobre a calibração:** _(a preencher)_

Se a taxa real não cair junto com a confiança declarada, a autoavaliação é ruído e
não deve alimentar a coluna "Confiança" da interface.

## A decisão que esta etapa precisa tomar

O prompt atual proíbe estimar a partir da escala do desenho:

> "Nunca calcule ou estime a área a partir da escala do desenho — utilize somente
> valores explicitamente escritos."

Essa regra é o que impede a IA de inventar números. Ela também inviabiliza a linha
"Rodapé" do fluxo alvo, porque rodapé sai do perímetro e perímetro quase nunca vem
escrito numa planta baixa — área vem ("12,50 m²"), perímetro não. A mesma tensão
vale para pé-direito, paredes e esquadrias.

- **Opção A** — rodapé e derivados saem do escopo da Fase 1. O produto entrega
  menos, e tudo que entrega é valor lido.
- **Opção B** — criar a classe _valor derivado_, com nível de confiança próprio e
  marcação explícita na memória de cálculo. O produto entrega a linha "Rodapé", ao
  custo de sustentar duas classes de dado com garantias diferentes.

**Decisão:** _(a registrar — A ou B)_

**Justificativa:** _(a registrar)_

A decisão condiciona as Etapas 2 (#72) e 6 (#73), e é o que define se o schema
ganha a distinção entre valor lido e valor derivado.

## Variações de prompt testadas

Registre o que melhorou **e o que piorou** — um prompt que piora é informação tão
útil quanto um que melhora, e sem o registro alguém tentará de novo.

| Variação | O que mudou no texto | Efeito medido | Manter? |
| -------- | -------------------- | ------------- | ------- |
|          |                      |               |         |

Ao adotar uma variação, incremente `EXTRACT_AMBIENTES_PROMPT_VERSION` em
`src/lib/ia/prompt.ts` e meça contra o dataset (#70) antes e depois:

```
npm run validar:dataset
```

## O que sai daqui

O resultado desta sessão é literalmente o conteúdo da Etapa 2 (#72): o schema
redesenhado, com cada campo justificado por uma linha da tabela acima. Campo sem
linha preenchida não entra no schema.
