# Ingestão Multi-Documento — Projetos Complementares no QuantIA

| Metadado | Detalhe |
| :--- | :--- |
| **Documento** | Diretriz Técnica de Ingestão e Compatibilização Multi-Disciplinar |
| **Versão** | 1.0.0 |
| **Status** | **Aprovado / Canônico** |
| **Data de Homologação** | 13 de Setembro de 2026 |
| **Referência de Issues** | [#87](https://github.com/Ooliveiradev/QuantIA-MVP/issues/87), [#85](https://github.com/Ooliveiradev/QuantIA-MVP/issues/85), [#82](https://github.com/Ooliveiradev/QuantIA-MVP/issues/82), [#81](https://github.com/Ooliveiradev/QuantIA-MVP/issues/81) |
| **Documentos Relacionados** | [docs/COBERTURA-MATERIAIS.md](./COBERTURA-MATERIAIS.md), [docs/ARCHITECTURE.md](./ARCHITECTURE.md) |

---

## 1. Premissa Fundamental

Conforme demonstrado no Mapa de Cobertura de Materiais ([docs/COBERTURA-MATERIAIS.md](./COBERTURA-MATERIAIS.md)), uma planta baixa arquitetônica contém áreas de piso, esquadrias e rodapés, **mas não contém** as grandezas necessárias para quantificar fundações, ferragens de concreto armado, circuitos elétricos ou prumadas de esgoto.

Para que o produto atenda ao objetivo da **Epic #81** de quantificar os materiais reais da obra sem estimar no escuro, o QuantIA implementa o pipeline de **Ingestão Multi-Documento**: a capacidade de receber, processar e conciliar simultaneamente múltiplos arquivos PDF classificados por disciplina de engenharia.

---

## 2. Disciplinas Suportadas e Grandezas Extraídas

```mermaid
flowchart TD
    subgraph Entrada ["Upload de Múltiplas Pranchas"]
        Arq["📐 Arquitetônico (PDF)"]
        Est["🏗️ Estrutural (PDF)"]
        Ele["⚡ Elétrico (PDF)"]
        Hid["💧 Hidrossanitário (PDF)"]
    end

    subgraph Extracao ["Agente Extrator Especializado"]
        Arq --> ExArq["Prompt & Schema Arquitetura<br/>Ambientes, Pisos, Vãos, Pé-direito"]
        Est --> ExEst["Prompt & Schema Estrutural<br/>Concreto (m³), Aço CA-50 (kg), Formas (m²)"]
        Ele --> ExEle["Prompt & Schema Elétrico<br/>Pontos (un), Eletrodutos (m), Cabos (m)"]
        Hid --> ExHid["Prompt & Schema Hidro<br/>Tubos Esgoto (m), Água Fria (m), Pontos"]
    end

    subgraph Reconciliacao ["Reconciliador & Auditor"]
        ExArq --> Rec["Reconciliador Inter-Disciplinar"]
        ExEst --> Rec
        ExEle --> Rec
        ExHid --> Rec
        Rec --> Aud["Agente Auditor (DIVERGENCIA_DISCIPLINAS)"]
    end

    subgraph Composicao ["Agente de Composições"]
        Rec --> Comp["Banco SINAPI Versionado (#85)<br/>Pisos, Alvenaria, Concreto, Aço, Tubos"]
        Comp --> Res["Relatório Comercial & Dashboard"]
    end
```

### 2.1 Arquitetura (`arquitetura`)
- **Documento**: Planta baixa de layout / acabamentos e cortes.
- **Grandezas**: Áreas de piso (m²), acabamentos especificados, pé-direito livre (m), quadro de esquadrias (portas e janelas).

### 2.2 Estrutural (`estrutural`)
- **Documento**: Prancha de formas e resumo de armações.
- **Grandezas**: Volume total de concreto usinado (m³), massa de aço CA-50/CA-60 (kg) ou taxa de armadura (kg/m³), área de contato de formas de madeira (m²), classe de resistência do concreto (Fck).
- **Composições SINAPI**: 94970 (Concreto usinado C30), 92762 (Armação de aço CA-50), 92412 (Formas de compensado resinado).

### 2.3 Elétrica (`eletrico`)
- **Documento**: Prancha de distribuição de pontos, unifilar e quadro de cargas.
- **Grandezas**: Contagem total de pontos de tomada e iluminação (un), metragem linear de eletrodutos corrugados PVC (m), metragem de cabos condutores de cobre (m), quadros de distribuição (QDC).
- **Composições SINAPI**: 91946 (Ponto de tomada 2P+T), 91834 (Eletroduto PVC flexível DN 25), 91926 (Cabo flexível 2,5mm²).

### 2.4 Hidrossanitária (`hidrossanitario`)
- **Documento**: Prancha de instalações de esgoto sanitário, água fria e isométricos.
- **Grandezas**: Tubulação PVC série normal esgoto DN 100mm (m), tubulação PVC soldável água fria DN 25mm (m), pontos de consumo (un), conexões hidráulicas.
- **Composições SINAPI**: 89714 (Tubo PVC esgoto 100mm), 89356 (Tubo PVC água fria 25mm).

---

## 3. Heurística e Classificação Confirmável pelo Usuário

1. **Inferência Prévia**:
   - Ao adicionar arquivos, o sistema avalia o nome do arquivo com a função pura `inferirDisciplinaPorNomeArquivo(nomeArquivo)` (`src/lib/ia/disciplinas/classificador.ts`).
   - Identifica radicais como `estrut`, `armacao`, `concreto`, `elet`, `unifilar`, `hidro`, `esgoto`, `sanit`.
2. **Confirmação na Interface**:
   - O orçamentista visualiza as tags e seletores de disciplina no componente `<MultiFileDropzone />`.
   - Pode alterar a disciplina de qualquer prancha antes de disparar o processamento.

---

## 4. Reconciliação Inter-Disciplinar e Regra de Divergência

Quando uma prancha elétrica ou hidrossanitária indica a metragem quadrada de um ambiente (ex.: "Quarto 1: 18,00 m²" na elétrica, enquanto a arquitetura indica "14,50 m²"):
- O `reconciliador.ts` calcula a variação percentual `|Área_Arq - Área_Disc| / Área_Arq * 100`.
- Se a variação for superior a **5%** e a diferença absoluta for maior que **0,5 m²**, o Agente Auditor dispara a inconsistência formal:
  - **Tipo**: `DIVERGENCIA_DISCIPLINAS`
  - **Severidade**: `media`
  - **Ação sugerida**: Notificação direta ao orçamentista para compatibilização entre os projetos.

---

## 5. Orçamento de Tempo, Latência e Segurança

- A rota `/api/extract` processa cada documento respeitando o timeout de segurança de 50 segundos.
- Requisições multi-documento utilizam a validação estrita de arquivo por extensão e por assinatura binária (*magic number* `%PDF-`), alinhada com as defesas de segurança da Issue #67 e #66.
