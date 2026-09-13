# Mapa de Cobertura de Materiais — QuantIA

| Metadado | Detalhe |
| :--- | :--- |
| **Documento** | Matriz de Rastreabilidade e Cobertura de Insumos da Construção Civil |
| **Versão** | 1.0.0 |
| **Status** | Aprovado |
| **Data de Emissão** | 13 de Setembro de 2026 |
| **Referência de Issues** | [#82](https://github.com/Ooliveiradev/QuantIA-MVP/issues/82), [#71](https://github.com/Ooliveiradev/QuantIA-MVP/issues/71), [#81](https://github.com/Ooliveiradev/QuantIA-MVP/issues/81) |
| **Vínculo de Requisitos** | [PRD (docs/PRD.md)](./PRD.md) — Seção 4 (Delimitação Formal de Escopo) |

---

## 1. Premissa e Propósito

O objetivo do **QuantIA** é automatizar o levantamento de quantitativos (*material takeoff*) com **100% de rastreabilidade, auditabilidade e fidelidade à realidade da obra**.

Uma planta baixa arquitetônica contém cômodos, áreas de piso, dimensões de esquadrias e indicações de acabamentos. Ela **não contém** profundidade de fundações, armaduras de aço em vigas, traçado milimétrico de eletrodutos nem diâmetro de colunas hidrossanitárias embutidas.

Sem um mapeamento explícito e formal, corre-se o risco de:
1. **Prometer materiais que o documento não contém**, gerando frustração ou desconfiança no orçamentista.
2. **Estimar silenciosamente por inteligência artificial**, violando a premissa fundamental do QuantIA: *"A IA apenas lê; quem calcula é o código determinístico"*.

Este documento estabelece o mapa canônico de qual insumo pode ser extraído, de qual documento ele provém, qual a classe técnica do dado gerado e qual a sua viabilidade de entrega.

---

## 2. Taxonomia das Classes de Dados

Conforme deliberado na **Issue #71** e documentado em [`docs/EXTRAIBILIDADE.md`](./EXTRAIBILIDADE.md), cada grandeza e insumo gerado pelo sistema recebe obrigatoriamente uma **Classe de Dado**:

```mermaid
flowchart LR
    subgraph Classes ["Classes Formais de Dados do QuantIA"]
        Lido["🟢 LIDO (Direto)<br/>Escrito explicitamente no desenho/carimbo"]
        Derivado["🟡 DERIVADO (Geométrico)<br/>Cálculo matemático sobre valores lidos"]
        Parametrizado["🔵 PARAMETRIZADO (Normativo)<br/>Índices SINAPI/TCPO ou premissa do usuário"]
    end

    Lido --> Derivado
    Derivado --> Parametrizado
```

1. **Lido (Extração Direta)**:
   - Valor textual ou numérico grafado expressamente na prancha (ex.: área de piso `12,80 m²`, cota `3,20 m`, escala `1:50`, código de esquadria `P-01`).
   - Alto grau de certeza; erro atribuível estritamente à qualidade visual do PDF ou à transcrição da IA.
2. **Derivado (Dedução Matemática e Geométrica)**:
   - Grandeza calculada deterministicamente através de formulações físicas e geométricas sobre dados lidos (ex.: perímetro `P = 4 × √área`, dedução de vãos de portas e janelas para área líquida de paredes `Área = P × h − Vãos`).
   - Rastreável com memória de cálculo estruturada e auditável.
3. **Parametrizado (Composição e Engenharia)**:
   - Coeficiente de consumo ou margem de perda decorrente de normas técnicas (ABNT), tabelas oficiais (SINAPI, TCPO da PINI) ou premissas configuradas pelo orçamentista (ex.: argamassa colante `5,00 kg/m²`, perda de porcelanato `8%`, pé-direito sugerido `2,70 m`).

---

## 3. Matriz Completa de Cobertura de Insumos

| Insumo | Disciplina | Documento de Origem | Grandeza Necessária | Classe do Dado | Viabilidade | Referência Normativa (SINAPI / TCPO) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Porcelanato / Piso Cerâmico** | Acabamentos | Planta Baixa Arquitetônica | Área (m²) | Lido | ✅ **Disponível Hoje** | SINAPI 87251 (Revestimento Cerâmico Piso) |
| **Piso Laminado / Vinílico** | Acabamentos | Planta Baixa Arquitetônica | Área (m²) | Lido | ✅ **Disponível Hoje** | SINAPI 92396 (Piso Vinílico / Laminado) |
| **Argamassa Colante AC-III** | Acabamentos | Planta Baixa + Composição | Consumo s/ área (kg) | Parametrizado | ✅ **Disponível Hoje** | SINAPI 37591 (5,0 kg/m² em dupla camada) |
| **Rejunte Cimentício** | Acabamentos | Planta Baixa + Composição | Consumo s/ área (kg) | Parametrizado | ✅ **Disponível Hoje** | SINAPI 34357 (0,5 kg/m² juntas 2mm) |
| **Rodapé Cerâmico / Poliestireno** | Acabamentos | Planta Baixa (Área e vãos) | Comprimento linear (m) | Derivado | ✅ **Disponível Hoje** | SINAPI 88648 (Rodapé h=7cm c/ argamassa) |
| **Emboço e Reboco Interno (Massa Única)** | Alvenaria | Planta Baixa (Perímetro × h − vãos) | Área vertical (m²) | Derivado | ✅ **Disponível Hoje** | SINAPI 87530 (Massa Única e=20mm) |
| **Pintura Acrílica Interna (2 demãos)** | Pintura | Planta Baixa (Área líq. paredes) | Área vertical (m²) | Derivado | ✅ **Disponível Hoje** | SINAPI 88489 (Pintura Acrílica Fosca) |
| **Portas Internas (Folha + Batente)** | Esquadrias | Quadro de Esquadrias / Planta | Contagem (un) | Lido | ✅ **Disponível Hoje** | SINAPI 90842 (Porta lisa 80x210 montada) |
| **Janelas de Alumínio / Vidro** | Esquadrias | Quadro de Esquadrias / Planta | Contagem (un) e Área (m²) | Lido | ✅ **Disponível Hoje** | SINAPI 94559 (Janela correr 2 fls alumínio) |
| **Soleiras e Peitoris de Granito** | Acabamentos | Planta Baixa + Esquadrias | Comprimento linear (m) | Derivado | 🟡 **Fase 2.2** | SINAPI 88649 (Soleira granito l=15cm) |
| **Vergas e Contravergas Moldadas** | Alvenaria | Quadro de Esquadrias | Comprimento linear (m) | Derivado | 🟡 **Fase 2.2** | SINAPI 93184 (Verga concreto armado l+40cm) |
| **Selador Acrílico** | Pintura | Área líquida de paredes | Consumo s/ área (L) | Parametrizado | 🟡 **Fase 2.2** | SINAPI 88485 (Fundo selador 0,16 L/m²) |
| **Massa Corrida / PVA** | Pintura | Área líquida de paredes | Consumo s/ área (kg) | Parametrizado | 🟡 **Fase 2.2** | SINAPI 88497 (Massa PVA 2 demãos 0,7 kg/m²) |
| **Contrapiso / Regularização (e=3cm)** | Alvenaria | Planta Baixa Arquitetônica | Volume (m³) / Área (m²) | Derivado | 🟡 **Fase 2.2** | SINAPI 87775 (Argamassa traço 1:3 e=3cm) |
| **Bloco Cerâmico / Concreto (Alvenaria)** | Alvenaria | Planta Baixa + Corte | Área vertical (m²) | Derivado | 🟡 **Fase 2.3** | SINAPI 89170 (Alvenaria vedação 14x19x39) |
| **Chapisco Interno / Externo** | Alvenaria | Área bruta de paredes | Área vertical (m²) | Derivado | 🟡 **Fase 2.3** | SINAPI 87878 (Chapisco convencional e=5mm) |
| **Louças Sanitárias (Bacias, Cubas)** | Instalações | Planta Baixa com Layout | Contagem (un) | Lido | 🟡 **Fase 2.3** | SINAPI 86888 (Bacia sanitária com caixa) |
| **Metais (Torneiras, Registros)** | Instalações | Planta Baixa / Detalhe BWC | Contagem (un) | Lido | 🟡 **Fase 2.3** | SINAPI 86906 (Torneira cromada 1/2") |
| **Concreto Usinado Fck 30 MPa** | Estrutura | Projeto Estrutural (Formas) | Volume (m³) | Exige Doc. Complementar | SINAPI 94970 (Concreto usinado bombeável) |
| **Aço CA-50 / CA-60 (Armaduras)** | Estrutura | Projeto Estrutural (Armação) | Massa (kg) / Comprimento | Exige Doc. Complementar | SINAPI 92762 (Armação pilar/viga aço CA-50) |
| **Formas de Madeira Resinada** | Estrutura | Projeto Estrutural (Formas) | Área de contato (m²) | Exige Doc. Complementar | SINAPI 92412 (Forma compensado resinado 12mm) |
| **Pontos de Tomada e Iluminação** | Elétrica | Projeto Elétrico | Contagem (un) | Exige Doc. Complementar | SINAPI 91946 (Ponto de tomada de embutir) |
| **Eletrodutos Flexíveis Corrugados** | Elétrica | Projeto Elétrico | Comprimento linear (m) | Exige Doc. Complementar | SINAPI 91834 (Eletroduto corrugado PVC DN 25) |
| **Cabos de Cobre Flexíveis (1.5 / 2.5 mm²)** | Elétrica | Projeto Elétrico | Comprimento linear (m) | Exige Doc. Complementar | SINAPI 91926 (Cabo flexível 2,5mm² 750V) |
| **Tubos e Conexões PVC Esgoto** | Hidrossanitário | Projeto Hidrossanitário | Comprimento (m) e peças | Exige Doc. Complementar | SINAPI 89714 (Tubo PVC esgoto DN 100mm) |
| **Tubos e Conexões PVC Água Fria** | Hidrossanitário | Projeto Hidrossanitário | Comprimento (m) e peças | Exige Doc. Complementar | SINAPI 89356 (Tubo PVC soldável DN 25mm) |
| **Telhas Cerâmicas / Concreto** | Cobertura | Projeto de Cobertura / Telhado | Área inclinada real (m²) | Exige Doc. Complementar | SINAPI 94441 (Telhamento cerâmica capa/canal) |
| **Madeiramento / Estrutura de Telhado** | Cobertura | Projeto de Cobertura | Volume madeira (m³) | Exige Doc. Complementar | SINAPI 92543 (Estrutura tesouras madeira) |

---

## 4. O que NÃO É Quantificável a partir de Planta Baixa Isolada

Para resguardar a integridade técnica do sistema e proteger o orçamentista de desvios financeiros graves, o QuantIA declara formalmente como **NÃO QUANTIFICÁVEL** apenas com planta baixa arquitetônica:

1. **Taxa de Armadura de Aço Estrutural (kg)**:
   - *Motivo*: A taxa de aço por m³ de concreto varia drasticamente conforme o vão livre, solo e sobrecargas (ex.: 80 a 120 kg/m³). Inferir bitolas de aço a partir de planta baixa é mero palpite e causa variações de orçamento superiores a 40% no custo da estrutura.
2. **Fundações Profundas e Contenções (Estacas, Tubulões, Muros)**:
   - *Motivo*: Dependem exclusivamente da sondagem SPT de solo e pranchas de fundação. Não existem vestígios dessas grandezas em uma planta de layout.
3. **Metragem Exata de Fiação e Circuitos Elétricos**:
   - *Motivo*: O traçado real dos eletrodutos pelo forro ou laje e os circuitos em quadro de distribuição (QDC) só constam no projeto elétrico diagramático.
4. **Tubulações Hidráulicas Verticais e Prumadas**:
   - *Motivo*: As descidas de água pluvial, esgoto e colunas de água fria só são auditáveis via cortes esquemáticos e pranchas isométricas de tubulação.
5. **Declividade Real e Madeiramento de Coberturas**:
   - *Motivo*: A área em planta baixa projeta a área horizontal plana. Sem a inclinação (em porcentagem ou graus) expressa no corte ou memorial, a área real de telhas com caimento é subestimada.

---

## 5. Fila de Implementação Orientada por Viabilidade

Com a separação dos Agentes Quantificador e Composições estabelecida na Fase 2, a ordem de expansão do roadmap segue a complexidade de obtenção do dado:

```mermaid
gantt
    title Fila de Implementação de Materiais por Viabilidade
    dateFormat  YYYY-MM
    section Nível 1 (Entregue)
    Pisos, Rodapés, Reboco, Pintura, Argamassa, Rejunte :done, 2026-08, 2026-09
    section Nível 2 (Fase 2.2)
    Soleiras, Peitoris, Vergas, Selador, Massa Corrida, Contrapiso :active, 2026-09, 2026-10
    section Nível 3 (Fase 2.3 / Multipranchas)
    Alvenaria de Blocos, Chapisco, Louças e Metais Básicos :2026-10, 2026-11
    section Nível 4 (Fase 3 / Complementares)
    Ingestão Estrutural, Elétrica e Hidrossanitária :2026-11, 2026-12
```

### Nível 1: Disponível no Core Atual
- Pisos por acabamento (m²)
- Rodapé linear derivado (m)
- Argamassa colante e Rejunte (kg)
- Emboço e Reboco de paredes internas (m²)
- Pintura acrílica interna (m²)
- Portas e janelas (contagem un e m² de vãos)

### Nível 2: Próxima Iteração (Fase 2.2)
- **Soleiras e Peitoris**: derivados dos vãos de portas e janelas já quantificados.
- **Vergas e Contravergas**: comprimentos derivados dos vãos acrescidos de transpasse normativo (20cm de cada lado).
- **Selador e Massa Corrida**: insumos derivados da mesma área líquida de parede com coeficientes SINAPI.
- **Contrapiso**: volume derivado da área total de piso multiplicado por espessura configurável (padrão 3cm).

### Nível 3: Expansão com Memorial Descritivo e Cortes (Fase 2.3)
- **Alvenaria de Vedação (Blocos e Argamassa de Assentamento)**: requer altura confirmada via corte ou pé-direito consolidado.
- **Chapisco Geral**: área bruta de paredes.
- **Louças e Metais**: contagem multimodal em ambientes sanitários com layout gráfico refinado.

### Nível 4: Ingestão de Projetos Complementares (Fase 3 — Issue #87)
- Ingestão de pranchas estruturais em PDF (leitura de quadros de ferragens e resumo de aço CA-50/60).
- Ingestão de projetos de instalações elétricas e hidrossanitárias (quadro de cargas e lista de materiais gerada pelo projetista).
