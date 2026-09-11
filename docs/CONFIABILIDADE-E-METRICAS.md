# Dossiê de Confiabilidade, Hiperconfiança da IA e Métricas Reais (QuantIA)

Este documento registra a auditoria empírica realizada na **Etapa 3** e na **Linha de Base do Dataset com 10 Projetos Reais**, detalhando as armadilhas de confiança de Modelos de Linguagem e os números reais medidos no código.

---

## 1. O Fenômeno da Hiperconfiança da IA (*Overconfidence Bias*)

Durante as sondas no Google AI Studio e no teste automatizado com o Gemini (`scripts/provar-extraibilidade.ts`), foi solicitado que a própria IA autoavaliasse seu nível de certeza (*alta*, *média* ou *baixa*) para cada ambiente extraído das pranchas arquitetônicas.

### O Confronto: Confiança Autodeclarada × Realidade

| Nível de Confiança Atribuído pela IA | Quantidade de Casos | Acertos Reais (Gabarito) | Taxa Real de Precisão |
| :--- | :---: | :---: | :---: |
| **"Alta Confiança"** | **219** (100%) | **80** | **36,5%** |
| **"Média Confiança"** | 0 (0%) | 0 | — |
| **"Baixa Confiança"** | 0 (0%) | 0 | — |

### Conclusão e Decisão de Engenharia
- **A autoavaliação da IA é puro ruído**: o modelo é hiperconfiante. Ele declarou "certeza absoluta / alta confiança" em todos os 219 ambientes que processou, mesmo quando a área estava truncada, quando leu carimbos invertidos ou quando o orçamento profissional agrupava cômodos.
- **A Regra Implementada no QuantIA**: a coluna **Confiança** exibida na interface **nunca** é fornecida pela IA. Ela é calculada de forma 100% determinística pelo código:
  - 🟢 **Alta**: Nome legível com área expressa em m² extraída diretamente do quadro de áreas.
  - 🟡 **Média**: Ambiente desenhado e identificado na planta, mas com área ausente ou inferida.
  - 🔴 **Baixa**: Ambiguidade de nomenclatura, área zerada ou inconsistência detectada pelo Auditor.

---

## 2. A Divergência de Área e Nomenclatura no Dataset

Ao rodar a validação do pipeline contra os 10 projetos reais do dataset (`npm run validar:dataset`), observou-se uma discrepância gritante entre tipologias de obra:

### A. Obras Residenciais Unifamiliares (Projetos 05, 06, 07, 09 e 10)
- **Recall de Ambientes**: **100,0%**
- **Erro Médio de Área**: **0,0%**
- **Precisão Matemática**: **100,0%**
- *Por quê?* Em casas e sobrados, a prancha arquitetônica é direta: cada quarto, sala e banheiro tem seu nome e sua área explicitamente escritos no interior do cômodo ("Dormitório 01 — 12,50 m²"). A IA lê perfeitamente.

### B. Equipamentos Públicos Complexos (FNDE Escola, Creche, UBS, Centro de Eventos)
- **Área Total do Gabarito Orçamentário**: 2.944,22 m²
- **Área Total Extraída pela IA**: 5.671,36 m²
- **Erro de Área Agregado**: **92,6%**
- **Recall de Ambientes**: 80,7% (92 identificados de 114 esperados; 139 extras apontados)
- *Por que essa discrepância ocorreu?*
  1. **Agrupamento Sintético no Orçamento**: Em obras públicas, a planilha orçamentária frequentemente sintetiza cômodos: cria uma única linha "Salas de Aula (180 m²)" em vez de listar Sala 1, Sala 2, Sala 3.
  2. **Extração Física Exaustiva da IA**: A IA leu todos os recintos físicos da planta (incluindo pátios descobertos, solários, sanitários individualizados, depósitos e áreas técnicas externas).
  3. Ao comparar o total da planta física com a planilha de orçamento que só quantificava a área coberta executável, o erro pareceu enorme (92,6%), mas decorre de uma divergência de escopo entre *desenho arquitetônico* e *planilha orçamentária sintética*.

---

## 3. A Realidade do que Está Escrito em Planta Baixa (Etapa 3 - Extraibilidade)

Nem tudo que o orçamentista precisa existe na prancha que ele entrega:

| Dado Necessário na Obra | Está Escrito na Planta Baixa? | Frequência Medida | Veredito no QuantIA |
| :--- | :---: | :---: | :--- |
| **Nome do Cômodo** | Sim | **10 de 10** (100%) | ✅ Lida diretamente |
| **Área em m²** | Sim (selo ou cômodo) | **10 de 10** (100%) | ✅ Lida diretamente |
| **Páginas / Pranchas** | Sim (carimbo) | **10 de 10** (100%) | ✅ Lida diretamente |
| **Quadro de Esquadrias** | Sim (tabela anexa) | **8 de 10** (80%) | ✅ Lida diretamente |
| **Pavimentos (Térreo/Sup.)** | Parcial | **6 de 10** (60%) | ⚠️ Opcional no schema |
| **Tipo de Acabamento** | Quase nunca | **2 de 10** (20%) | ⚠️ Acerto real de apenas **31,8%**. Geralmente fica no memorial descritivo. |
| **Pé-Direito (\(h\))** | Quase nunca | **2 de 10** (20%) | ❌ Prancha de planta não tem altura; altura fica nas pranchas de corte. |
| **Perímetro (Rodapé)** | Quase nunca | **1 de 10** (10%) | ❌ **Bloqueia o rodapé automático**. Perímetro quase nunca vem cotado em texto. |

---

## 4. O Eixo de Composição e Matemática: 0,0% de Erro

Enquanto a leitura visual de documentos depende da clareza do projetista humano, o motor matemático do QuantIA opera com perfeição auditável:

- **Erro de Composição de Insumos**: **0,0%**
- Em todos os 8 orçamentos analíticos do dataset, as fórmulas determinísticas do QuantIA bateram exatamente centímetro por centímetro:
  - Fator de perda padronizado: **8,0%**
  - Consumo de Argamassa Colante AC-III: **5,00 kg/m²** (SINAPI 87257 / TCPO)
  - Consumo de Rejunte: **0,50 kg/m²** (SINAPI 87251 / TCPO)

---

## 5. Como Apresentar Esses Fatos para o Cliente / Stakeholders

1. **Apresente o QuantIA como um "Copiloto Auditor", não como um gerador cego de planilhas**:
   - A IA faz o trabalho pesado de escanear a prancha e preencher a tabela em 10 segundos.
   - O orçamentista bate o olho nos alertas do Auditor e na memória de cálculo transparente.
2. **Destaque a Honestidade dos Números**:
   - Outros softwares prometem "100% de automação" e entregam dados inventados que causam prejuízos na compra de materiais.
   - O QuantIA só extrai o que o arquiteto escreveu e deixa isso transparente para o engenheiro orçamentista.
