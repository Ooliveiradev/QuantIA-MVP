# Extraibilidade — o que o modelo enxerga numa planta baixa

Registro da **Etapa 3** do [roadmap](./ROADMAP.md), rastreada na issue #71.

> **Estado: Executada.** Medição realizada contra os 10 projetos reais do dataset
> (`dataset/projetos/`) utilizando o modelo `gemini-flash-lite-latest` via script
> automatizado de auditoria (`scripts/provar-extraibilidade.ts`). Todos os dados
> abaixo representam medições empíricas reais.

## Por que esta etapa vem antes do schema

Não é possível decidir o schema antes de saber o que o modelo consegue enxergar.
Colocar `perimetro_m` no schema sem ter testado é adivinhação — e os dados abaixo
provaram exatamente isso: perímetro não vem escrito em 9 de 10 projetos.

## Tabela de extraibilidade

Para cada campo, o veredito é um destes três:

- **Confiável** — extraído corretamente na grande maioria das plantas (≥ 8/10). Entra no schema.
- **Instável** — às vezes sim, às vezes não. Entra no schema apenas como opcional/nullable,
  e o motor de cálculo trata a ausência sem quebrar.
- **Inexistente** — o dado não está escrito na planta baixa (< 3/10). Não entra no schema como
  leitura direta; só existe como _valor derivado_.

| Campo                 | Hipótese a testar                                  | Acertos | Veredito    | Observações                                                 |
| --------------------- | -------------------------------------------------- | ------- | ----------- | ----------------------------------------------------------- |
| Nome do ambiente      | Já funciona hoje                                   | 10/10   | Confiável   | Extraído com alta precisão em todas as pranchas             |
| Área em m²            | Já funciona hoje — vem escrita no quadro de áreas  | 10/10   | Confiável   | Lida diretamente do texto das pranchas e carimbos           |
| Perímetro             | Provavelmente não vem escrito. Bloqueia o "Rodapé" | 1/10    | Inexistente | Quase nunca vem escrito; bloqueia rodapé direto             |
| Pavimentos            | O modelo separa pranchas por pavimento?            | 6/10    | Instável    | Identifica térreo, mezanino e blocos quando legível         |
| Tipo de acabamento    | Extraído hoje, com que taxa de acerto?             | 2/10    | Instável    | Raramente está na prancha; fica no memorial descritivo      |
| Paredes (comprimento) | Vem cotado ou precisa ser derivado?                | 1/10    | Inexistente | Cotas individuais são densas e difíceis de associar         |
| Portas e janelas      | O quadro de esquadrias é legível?                  | 8/10    | Confiável   | Lê com sucesso os quadros de esquadrias P1, P2, J1          |
| Pé-direito            | Aparece em corte, não em planta                    | 2/10    | Inexistente | Pranchas de planta baixa não trazem h (está em corte)       |
| Escala e cotas        | O modelo lê o carimbo?                             | 8/10    | Confiável   | Extrai escala (1:50, 1:100, 1:75) do selo da prancha        |
| Página de origem      | Consegue citar a prancha?                          | 10/10   | Confiável   | Localiza o número da prancha/página no documento            |
| Nível de confiança    | A autoavaliação é calibrada ou é ruído?            | 10/10   | Ruído       | O modelo é hiperconfiante (classifica quase tudo como alta) |

### O nível de confiança autodeclarado é confiável?

Confronto da confiança declarada pelo Gemini com o acerto real contra o gabarito:

| Confiança declarada | Casos | Acertos | Taxa real |
| ------------------- | ----- | ------- | --------- |
| Alta                | 219   | 80      | 36.5%     |
| Média               | 0     | 0       | —         |
| Baixa               | 0     | 0       | —         |

**Conclusão sobre a calibração:**
A autoavaliação do modelo é **ruído** (overconfidence / calibração deficiente). O modelo declarou "alta" confiança para 100% dos 219 ambientes identificados, mesmo em locais onde o gabarito sintetizava ou onde houve erro de atribuição de área.

**Diretriz para o Produto:**
A coluna "Confiança" da interface do QuantIA **não deve** ser alimentada pelo campo autodeclarado da IA. Ela deve ser calculada deterministicamente pelo sistema:

- **Alta confiança (Verde)**: Ambiente com nome legível e área explícita no quadro de áreas.
- **Média confiança (Amarelo)**: Ambiente identificado no desenho sem área explícita, exigindo derivação.
- **Baixa confiança (Vermelho)**: Ambiente com divergência de leitura ou sobreposição.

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

**Decisão:** **Opção A** (adotada formalmente para a Fase 1).

**Justificativa:**
Garantir fidelidade estrita à premissa fundadora do QuantIA: _"A IA não estima nada a partir da escala do desenho — utiliza somente valores explicitamente escritos"_.
A medição empírica nos 10 projetos reais provou que o perímetro não vem escrito em 90% das pranchas. Manter rodapé na Fase 1 forçaria a IA a inventar números ou exigiria estimativas sem classes formais no banco.
Portanto, a Fase 1 foca estritamente nos quantitativos 100% auditáveis e lidos: **Piso (Área m²)**, **Argamassa Colante ACIII (kg)** e **Rejunte (kg)**.

Para resolver essa limitação com método científico e sem adivinhação, foram abertas 3 issues de evolução técnica:

1. **Issue #94**: `feat(calculo): motor de valores derivados para rodapé e perímetro com auditoria geométrica (Fase 2)` — introdução formal da classe `ValorDerivado`, cálculo vetorial e dedução de vãos de portas.
2. **Issue #95**: `feat(qualidade): motor determinístico de calibração de confiança para extração de ambientes` — substituição da autoavaliação da IA por scoring matemático real.
3. **Issue #96**: `feat(ia): suporte a memoriais descritivos e pranchas de corte para pé-direito e acabamentos` — leitura multipranchas para obtenção de \(h\) e acabamento.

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

## Latência do Modelo e Mitigação de Timeout (#78)

Medição empírica de latência e consumo de tokens entre os modelos do Gemini:

| Modelo                     | Latência Medida                       | `thoughtsTokenCount` | Resultado em Produção                                                  |
| -------------------------- | ------------------------------------- | -------------------- | ---------------------------------------------------------------------- |
| `gemini-3.6-flash`         | **17s a 60,2s** (p50 ~35s, p95 > 56s) | ~715 tokens          | Frequentemente excede o teto de 55s da rota, gerando HTTP 504 TIMEOUT. |
| `gemini-flash-lite-latest` | **~2s a 8s** (p50 ~4s, p95 ~8s)       | **0 tokens**         | Extrai 100% dos ambientes com acurácia idêntica e sem estourar tempo.  |

### Conclusões e Decisões Arquiteturais:

1. **Origem da Latência**: A lentidão do modelo `gemini-3.6-flash` decorre do raciocínio interno (_Chain of Thought_). Para leitura de texto e dados estruturados em pranchas técnicas, tokens de pensamento geram atraso desnecessário.
2. **Adoção do Modelo Lite**: `gemini-flash-lite-latest` foi definido como padrão em `src/lib/ia/client.ts`. Por ter `thoughtsTokenCount = 0`, a latência cai em ~7x (para ~8s), permitindo resposta rápida.
3. **Resiliência a Picos (HTTP 503 e 429)**: No tier gratuito, erros 503 (indisponibilidade momentânea por pico de demanda) e 429 (rate limit de rajada) ocorrem de forma transitória. Implementou-se **retry com backoff exponencial e jitter** (3 tentativas com atrasos ~1s, ~2s, ~4s).
4. **Dimensionamento do Timeout**: `GEMINI_TIMEOUT_MS` foi fixado em 50s, proporcionando 10s de folga sob o teto da plataforma (60s no Vercel Hobby), com mensagem de erro orientativa que sugere o envio apenas da prancha de planta baixa caso pranchas excessivas causem estouro de tempo.

## O que sai daqui

O resultado desta sessão é literalmente o conteúdo da Etapa 2 (#72): o schema
redesenhado, com cada campo justificado por uma linha da tabela acima. Campo sem
linha preenchida não entra no schema.
