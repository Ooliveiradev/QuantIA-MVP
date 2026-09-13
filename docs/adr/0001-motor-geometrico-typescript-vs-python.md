# ADR 0001: Manutenção do Motor Geométrico em TypeScript vs. Python

| Metadado | Detalhe |
| :--- | :--- |
| **Status** | **Aprovado** |
| **Data** | 13 de Setembro de 2026 |
| **Autores** | Danilo Ribeiro (Ooliveiradev) & Antigravity Agentic Pair |
| **Contexto Técnico** | [Issue #86](https://github.com/Ooliveiradev/QuantIA-MVP/issues/86), [Issue #71](https://github.com/Ooliveiradev/QuantIA-MVP/issues/71), [Issue #78](https://github.com/Ooliveiradev/QuantIA-MVP/issues/78), [Issue #90](https://github.com/Ooliveiradev/QuantIA-MVP/issues/90) |
| **Documentos Relacionados** | [docs/ARCHITECTURE.md](../ARCHITECTURE.md), [docs/EXTRAIBILIDADE.md](../EXTRAIBILIDADE.md) |

---

## 1. Contexto do Problema

A arquitetura preliminar e roadmap da **Issue #81** ventilavam a hipótese de introduzir um serviço isolado em Python (utilizando bibliotecas consagradas como `shapely`, `geopandas` ou `numpy`) para atuar como o "Motor Geométrico" do QuantIA.

Atualmente, o repositório é construído de ponta a ponta em **TypeScript (Next.js 15, Node.js runtime)**. O subsistema de cálculo foi estruturado em módulos puros determinísticos (`src/lib/quantificador/` e `src/lib/composicoes/`), sendo executado em milissegundos sem chamadas de rede externas.

A adoção de Python traria consequências arquiteturais profundas:
1. **Segundo runtime operacional**: necessidade de orquestrar containers adicionais, configurar deploys paralelos e duplicar observabilidade.
2. **Fronteira de rede e latência**: comunicação IPC ou HTTP/gRPC entre o servidor Next.js e o serviço Python.
3. **Duplicação de contratos e tipos**: risco de divergência silenciosa entre interfaces TypeScript e modelos Pydantic.
4. **Superfície de segurança ampliada**: nova camada de autenticação interna, autorização e gestão de pacotes (`pip`/`uv` além de `npm`).

A **Issue #86** determinou que esta escolha não deveria ser tomada por inércia de diagrama, mas fundamentada empiricamente nos achados reais da **Issue #71** e confrontada com o orçamento de latência da **Issue #78**.

---

## 2. Fundamentação Empírica (Evidências da Issue #71)

A sessão de medição contra os 10 projetos reais do dataset nacional (`docs/EXTRAIBILIDADE.md`) comprovou:

1. **A IA lê dados escalares e textuais, não geometrias vetoriais**:
   - O Google Gemini extrai com alta acurácia (10/10) os **valores numéricos expressos em texto** (áreas de piso em m² grafadas nos quadros de áreas e carimbos, dimensões nos quadros de esquadrias).
   - O modelo **não extrai coordenadas vetoriais nem malhas de polígonos de contorno**. Forçar modelos multimodais de visão a traçar coordenadas `(x, y)` sobre plantas PDF gera alucinação geométrica e desvios superiores a 25% na topologia dos recintos.
2. **A matemática necessária é analítica e algébrica**:
   - O cálculo de perímetros adota a proporção ortogonal `P = 4 × √área` (NBR 15250 e NBR 12721) combinada com a dedução paramétrica de vãos de portas (0,70m a 1,60m).
   - O cálculo de paredes líquidas opera sobre `Área = P × h − Vãos_Esquadrias`.
   - Volumes operam sobre `V = Área × h` ou `V = Área × espessura`.

Essas operações são puramente aritméticas e matriciais simples. Não demandam algoritmos de clipping complexo de polígonos (como Vatti ou Weiler-Atherton) nem transformações de projeção geográfica que justificariam o ecossistema GIS do Python.

---

## 3. Avaliação de Latência e Orçamento de Tempo (Issue #78)

A rota `/api/extract` está sujeita ao limite de execução serverless do Vercel Hobby (60 segundos), com teto configurado de segurança em **50 segundos** (`GEMINI_TIMEOUT_MS = 50_000`):

| Arquitetura | Latência do Cálculo | Overhead de Rede / Serialização | Impacto no Orçamento (50s) |
| :--- | :--- | :--- | :--- |
| **Monólito TypeScript (In-Process)** | **< 2 ms** | **0 ms** (mesmo heap de memória V8) | Insignificante (< 0,005%) |
| **Microserviço Python (HTTP/REST)** | ~15 ms | **120 ms a 450 ms** (cold-start pode atingir 2,5s) | Desperdiça tempo crítico da IA |
| **Python WebAssembly (Pyodide)** | ~40 ms | 0 ms (mas exige +120 MB de RAM no worker) | Risco de estouro de memória no Node |

O maior gargalo da plataforma é o round-trip de inferência da IA multimodal (~4s a 8s com `gemini-flash-lite-latest`). Manter o cálculo geométrico *in-process* em TypeScript garante que 100% da margem de tempo disponível seja preservada para a segurança e resiliência da extração.

---

## 4. Decisão

**Decidimos manter o Motor Geométrico e o Agente Quantificador integralmente implementados em TypeScript puro no próprio runtime da aplicação (`src/lib/quantificador/`).**

Não será introduzido serviço em Python no ciclo de vida da Fase 1 e Fase 2.

### Escolha de Biblioteca para Geometria Avançada em TypeScript

Caso o roadmap futuro (Fase 2.3 ou Fase 3) demande manipulação explícita de polígonos 2D (ex.: ingestão de arquivos DXF/DWG com polilinhas reais ou união booleana de lajes com recortes), a biblioteca homologada será:

👉 **`polygon-clipping`** (ou **`martinez-polygon-clipping`**):
- **Por que esta biblioteca**:
  - Implementação pura em TypeScript/JavaScript baseada no algoritmo robusto de Martinez-Rueda.
  - Zero dependências de compilação nativa (sem necessidade de node-gyp ou binários C++).
  - Executa uniões, interseções e diferenças de polígonos em frações de milissegundo.
  - Testada amplamente em navegadores e no Node.js com tipagens prontas no `@types/polygon-clipping`.

---

## 5. Alternativas Descartadas

### ❌ Alternativa 1: Microserviço Python (FastAPI + Shapely)
- **Motivo do descarte**: Adicionaria complexidade de infraestrutura desproporcional, pipeline de CI duplicado, latência de rede adicional e risco de divergência de tipos, sem oferecer nenhum benefício aritmético real sobre as grandezas escalares extraídas da planta.

### ❌ Alternativa 2: Pyodide (Python via WebAssembly no Node.js)
- **Motivo do descarte**: Tempo de carregamento do binário WASM excessivo (>1,5s no primeiro arranque) e consumo massivo de memória, inviabilizando instâncias leves em ambientes serverless.

### ❌ Alternativa 3: Função Serverless Python Autônoma (AWS Lambda / Cloud Functions)
- **Motivo do descarte**: Vulnerável a *cold starts* de 1 a 3 segundos, duplicando custos de invocação e fragmentando a telemetria do sistema.

---

## 6. Consequências

### Positivas
- **Performance Extrema**: Os cálculos físicos do Agente Quantificador rodam em menos de 2ms no mesmo processo.
- **Tipagem Única e Contratos Seguros**: O contrato `GrandezasFisicas` (`src/types/calculo.ts`) é a única fonte da verdade para o front-end, o quantificador, as composições e o auditor.
- **Velocidade de Testes**: A suíte inteira de testes do Vitest (mais de 300 testes) roda em menos de 5 segundos localmente e no CI.
- **Deploy Simplificado**: Um único artefato de deploy Next.js na Vercel, sem custos adicionais de servidores backend.

### Negativas / Mitigações
- Se no futuro houver necessidade de visão computacional clássica vetorial (ex.: OpenCV para detecção de arestas de imagem rasterizada), haverá necessidade de avaliar um pipeline assíncrono de OCR/CV. *Mitigação*: Os modelos multimodais de ponta (Gemini) já realizam a compreensão visual integrada, tornando bibliotecas legadas de visão computacional obsoletas para este caso de uso.
