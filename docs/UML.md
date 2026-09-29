# Modelagem Arquitetural UML — QuantIA

> **Backend histórico:** os diagramas de Supabase/PostgreSQL representam o
> desenho anterior do produto. O fluxo implementado usa Firebase Auth e grava
> reportes via Firebase Admin no Firestore. Veja [Acesso à beta](BETA-ACESSO.md).

| Metadado | Detalhe |
| :--- | :--- |
| **Documento** | Especificação Técnica e Modelagem Visual do Sistema |
| **Versão** | 1.1.0 |
| **Status** | Aprovado |
| **Data de Emissão** | 11 de Setembro de 2026 |
| **Padrão Gráfico** | Mermaid (renderização nativa no GitHub) |
| **Referência de Requisitos** | [PRD (docs/PRD.md)](PRD.md) \| [Arquitetura (docs/ARCHITECTURE.md)](ARCHITECTURE.md) |

---

## 1. Visão Geral da Modelagem

Este documento formaliza a arquitetura e a engenharia de software do **QuantIA** por meio de 5 diagramas UML padronizados em Mermaid. A modelagem atende à **Issue #59** e estabelece as diretrizes estruturais para a evolução da plataforma, em especial:
- A definição de atores e fronteiras de uso (Casos de Uso);
- A consistência com as tipagens canônicas do TypeScript em `src/types/` (Classes e Domínio);
- O isolamento estrito de dados por usuário com Row Level Security (Entidade-Relacionamento);
- A dinâmica ponta a ponta com autenticação e validações de segurança (Sequência);
- A separação inviolável entre a IA leitora e o motor determinístico (Componentes).

---

## 2. Diagrama de Casos de Uso

Mapeia as interações dos três perfis do sistema com as funcionalidades da plataforma.

```mermaid
flowchart LR
    %% Atores
    subgraph Atores ["Atores do Sistema"]
        V["👤 Visitante (Anônimo)"]
        O["👷 Orçamentista (Autenticado)"]
        A["🛡️ Administrador"]
    end

    %% Fronteira do Sistema
    subgraph QuantIA ["Fronteira do Sistema QuantIA"]
        UC01(["UC-01: Fazer Upload de Planta (PDF)"])
        UC02(["UC-02: Executar Extração Multimodal"])
        UC03(["UC-03: Visualizar Quantitativos e Memória"])
        UC04(["UC-04: Editar Ambientes e Áreas"])
        UC05(["UC-05: Reportar Inconsistência na Prancha"])
        UC06(["UC-06: Persistir Histórico de Projetos"])
        UC07(["UC-07: Exportar quantitativos (Planilha/PDF)"])
        UC08(["UC-08: Excluir Planta / Direito ao Esquecimento"])
        UC09(["UC-09: Gerenciar Catálogo Global (SINAPI/TCPO)"])
        UC10(["UC-10: Auditar Logs e Consumo de IA"])
        UC11(["UC-11: Configurar Rate Limiting e Segurança"])
    end

    %% Relações do Visitante
    V --> UC01
    V --> UC02
    V --> UC03
    V --> UC04
    V --> UC05

    %% Relações do Orçamentista
    O --> UC01
    O --> UC02
    O --> UC03
    O --> UC04
    O --> UC05
    O --> UC06
    O --> UC07
    O --> UC08

    %% Relações do Administrador
    A --> UC03
    A --> UC09
    A --> UC10
    A --> UC11
```

---

## 3. Diagrama de Classes e Domínio

Reflete rigorosamente os tipos e interfaces TypeScript implementados em `src/types/` e utilizados nos módulos de negócio (`src/lib/ia/`, `src/lib/calculator/`, `src/lib/auditor/`).

```mermaid
classDiagram
    direction TB

    class NivelConfianca {
        <<enumeration>>
        alta
        media
        baixa
    }

    class CategoriaMaterial {
        <<enumeration>>
        revestimento
        argamassa
        rejunte
        alvenaria
        aglomerante
        agregado
        tinta
    }

    class UnidadeMaterial {
        <<enumeration>>
        m2
        kg
        un
        m3
        L
    }

    class InconsistenciaTipo {
        <<enumeration>>
        AREA_AUSENTE
    }

    class Ambiente {
        +string nome
        +number area_m2
        +string tipo_acabamento_informado
        +number pagina_origem
        +string pavimento
        +NivelConfianca confianca
    }

    class ExtractionResult {
        +string projeto
        +Ambiente[] ambientes
    }

    class ItemCalculo {
        +string material
        +string unidade
        +number quantidade
        +string memoria
    }

    class ResultadoCalculo {
        +number areaTotalM2
        +number areaComPerdaM2
        +ItemCalculo[] itens
    }

    class Material {
        +string material
        +CategoriaMaterial categoria
        +UnidadeMaterial unidade
        +number consumoPorUnidade
        +number perdaPadrao
        +string fonte
        +string dataAtualizacao
    }

    class Inconsistencia {
        +InconsistenciaTipo tipo
        +string ambiente
        +string mensagem
    }

    class ExtractApiSuccessResponse {
        +string status
        +string fileName
        +number fileSize
        +ExtractionResult data
        +ResultadoCalculo resultado
        +Inconsistencia[] inconsistencias
    }

    %% Relacionamentos
    ExtractionResult "1" *-- "many" Ambiente : contem
    Ambiente --> NivelConfianca : possui
    ResultadoCalculo "1" *-- "many" ItemCalculo : possui
    Material --> CategoriaMaterial : classificado por
    Material --> UnidadeMaterial : medido em
    Inconsistencia --> InconsistenciaTipo : categorizada como
    ExtractApiSuccessResponse --> ExtractionResult : carrega
    ExtractApiSuccessResponse --> ResultadoCalculo : carrega
    ExtractApiSuccessResponse --> Inconsistencia : lista
```

---

## 4. Diagrama Entidade-Relacionamento (ER — Banco Supabase / RLS)

Modela as tabelas do PostgreSQL gerenciadas pelo Supabase. O modelo enfatiza a presença obrigatória da coluna de proprietário (`user_id`) em todas as tabelas contendo dados de usuários, provendo o alicerce para as políticas de segurança **Row Level Security (RLS)** (`USING (auth.uid() = user_id)`).

```mermaid
erDiagram
    AUTH_USERS ||--o{ PROFILES : "estende"
    AUTH_USERS ||--o{ PROJETOS : "possui"
    AUTH_USERS ||--o{ ARQUIVOS_PLANTA : "envia"
    AUTH_USERS ||--o{ CATALOGO_MATERIAIS : "customiza"

    PROJETOS ||--o{ ARQUIVOS_PLANTA : "contem"
    PROJETOS ||--o{ EXTRACOES : "gera"
    PROJETOS ||--o{ CALCULOS_ORCAMENTO : "armazena"

    EXTRACOES ||--o{ AMBIENTES : "identifica"
    CALCULOS_ORCAMENTO ||--o{ ITENS_CALCULO : "detalha"
    CATALOGO_MATERIAIS ||--o{ ITENS_CALCULO : "parametrizado por"

    AUTH_USERS {
        uuid id PK
        string email
        timestamp created_at
    }

    PROFILES {
        uuid id PK,FK "auth.users.id"
        string nome_completo
        string cargo
        string empresa
        timestamp created_at
    }

    PROJETOS {
        uuid id PK
        uuid user_id FK "Proprietario (RLS: auth.uid())"
        string nome
        string descricao
        string status
        timestamp created_at
        timestamp updated_at
    }

    ARQUIVOS_PLANTA {
        uuid id PK
        uuid projeto_id FK
        uuid user_id FK "Proprietario (RLS: auth.uid())"
        string storage_path "Caminho no Supabase Storage"
        bigint tamanho_bytes
        string hash_sha256
        timestamp criado_em
        timestamp expira_em "Politica de retencao LGPD"
    }

    EXTRACOES {
        uuid id PK
        uuid projeto_id FK
        uuid user_id FK "Proprietario (RLS: auth.uid())"
        string modelo_ia "Ex.: gemini-2.5-flash"
        string versao_prompt "Ex.: prompt-v3"
        jsonb raw_payload "Saida estruturada JSON"
        timestamp criado_em
    }

    AMBIENTES {
        uuid id PK
        uuid extracao_id FK
        uuid user_id FK "Proprietario (RLS: auth.uid())"
        string nome
        numeric area_m2
        string tipo_acabamento
        string pavimento
        integer pagina_origem
        string confianca "alta | media | baixa"
    }

    CALCULOS_ORCAMENTO {
        uuid id PK
        uuid projeto_id FK
        uuid user_id FK "Proprietario (RLS: auth.uid())"
        numeric area_total_m2
        numeric area_com_perda_m2
        timestamp criado_em
    }

    ITENS_CALCULO {
        uuid id PK
        uuid calculo_id FK
        uuid user_id FK "Proprietario (RLS: auth.uid())"
        uuid material_id FK
        string nome_material
        string unidade
        numeric quantidade
        text memoria_calculo
    }

    CATALOGO_MATERIAIS {
        uuid id PK
        uuid user_id FK "NULL se global; UUID se customizado"
        string nome
        string categoria
        string unidade
        numeric consumo_por_unidade
        numeric perda_padrao
        string fonte "Ex.: SINAPI/Caixa, TCPO PINI"
        date data_atualizacao
    }
```

> **Políticas de Row Level Security (RLS) Aplicadas:**
> ```sql
> ALTER TABLE projetos ENABLE ROW LEVEL SECURITY;
> CREATE POLICY "Isolamento por usuario" ON projetos
>   FOR ALL USING (auth.uid() = user_id);
> ```

---

## 5. Diagrama de Sequência (Fluxo Ponta a Ponta)

Descreve a dinâmica de processamento do upload de uma prancha até a entrega do resultado, destacando verificações de segurança, autorização, rate limiting e tolerância a falhas.

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as 👷 Orçamentista / Visitante
    participant UI as 🖥️ Frontend (Dropzone / React)
    participant Guard as 🛡️ Request Guard & Rate Limit
    participant API as ⚙️ API Next.js (/api/extract)
    participant Extrator as 🤖 Agente 1: Extrator (src/lib/ia)
    participant Gemini as ☁️ Google Gemini 2.5 API
    participant Quantificador as 📐 Agente 2: Quantificador (src/lib/quantificador)
    participant Compositor as 🏗️ Agente 3: Compositor (src/lib/composicoes)
    participant Auditor as 🔍 Agente 4: Auditor (src/lib/auditor)

    Usuario->>UI: Arrastar arquivo planta.pdf (<10MB)
    UI->>UI: Validar extensão (.pdf) e tamanho
    UI->>Guard: POST /api/extract (FormData com PDF)

    alt Excesso de Requisições (Rate Limit Violado)
        Guard-->>UI: HTTP 429 Too Many Requests (Retry-After)
        UI-->>Usuario: Exibir alerta: Limite de taxa excedido. Aguarde X segundos.
    else Requisição Autorizada
        Guard->>API: Repassar requisição sanitizada
        
        %% Agente 1: Extrator
        API->>Extrator: extrairAmbientesDePdf(buffer)
        Extrator->>Gemini: generateContent(PDF Base64, prompt_v3, JSON_SCHEMA)
        
        alt Falha ou Timeout no Provedor de IA (>55s / Cota)
            Gemini-->>Extrator: Erro 503 / 429 / Timeout
            Extrator-->>API: Exception (Erro de extração)
            API-->>UI: HTTP 500/502 com mensagem amigável
            UI-->>Usuario: Exibir alerta: Falha na análise da IA. Tente novamente.
        else Sucesso na Extração
            Gemini-->>Extrator: Resposta JSON Estruturada
            Extrator->>Extrator: calcularConfiancaAmbiente(ambientes)
            Extrator-->>API: ExtractionResult (ambientes, esquadrias, pé-direito)

            %% Agente 2: Quantificador
            API->>Quantificador: quantificarGrandezas(ambientes, opcoes)
            Note over Quantificador: Medição física pura: m², m, m³, un (sem perdas ou materiais)
            Quantificador-->>API: GrandezasFisicas

            %% Agente 3: Compositor
            API->>Compositor: aplicarComposicoes(grandezas, opcoes, ambientes)
            Note over Compositor: Aplica perdas normativas, coeficientes SINAPI/TCPO e memórias
            Compositor-->>API: ResultadoCalculo (itens + área total)

            %% Agente 4: Auditor
            API->>Auditor: auditarCadeia({ ambientes, grandezas, resultado })
            Note over Auditor: Audita áreas, acabamentos, faixas, duplicidades e confiança
            Auditor-->>API: Inconsistencia[] (alta, média, baixa)

            API-->>UI: HTTP 200 OK (ExtractApiSuccessResponse)
            UI->>Usuario: Renderizar Dashboard, Memória Modular e Alertas
        end
    end
```

---

## 6. Diagrama de Componentes (Fronteira Arquitetural)

Ilustra a divisão modular do código-fonte, ressaltando o princípio de que a **IA apenas extrai dados visuais/textuais**, enquanto os **Agentes Quantificador e Compositor realizam o cálculo determinístico puro**, e o **Agente Auditor valida a cadeia ponta a ponta**.

```mermaid
flowchart TD
    subgraph Cliente ["Camada de Apresentação (Browser)"]
        C_Page["app/page.tsx (Landing Page)"]
        C_Upload["components/upload/ (Dropzone & Estado)"]
        C_Dash["components/dashboard/ (Tabelas & Memória)"]
        C_UI["components/ui/ (Botões, Cards, Ícones)"]
    end

    subgraph ServidorNext ["Camada de Borda e API (Node.js / Next.js)"]
        API_Extract["app/api/extract/route.ts"]
        API_CSP["app/api/csp-report/route.ts"]
        MW_Guard["lib/security/request-guard.ts"]
        MW_RateLimit["lib/security/rate-limit.ts"]
        MW_Headers["lib/security/headers.ts"]
    end

    subgraph ModuloExtrator ["Agente 1: Extrator Multimodal (src/lib/ia/)"]
        IA_Client["client.ts (Google Gen AI SDK)"]
        IA_Prompt["prompt.ts (Prompt Antialucinação v3)"]
        IA_Schema["schema.ts (Strict JSON Schema)"]
        IA_Extract["extract.ts (Leitura e Confiança Determinística)"]
    end

    subgraph ModuloQuantificador ["Agente 2: Quantificador Físico (src/lib/quantificador/)"]
        QUANT_Core["quantificador.ts (Medição Pura de m², m, m³, un)"]
        QUANT_Geom["geometria.ts (Perímetros e Dedução de Vãos)"]
    end

    subgraph ModuloCompositor ["Agente 3: Compositor Normativo (src/lib/composicoes/)"]
        COMP_Core["compositor.ts (Aplicação de Perdas e Memórias)"]
        COMP_Cat["composicoes.ts (Catálogo Oficial SINAPI / TCPO)"]
        COMP_Acab["acabamento.ts (Resolução de Materiais)"]
    end

    subgraph ModuloAuditor ["Agente 4: Auditor de Cadeia (src/lib/auditor/)"]
        AUD_Core["auditor.ts (Orquestrador auditarCadeia)"]
        AUD_Regras["regras.ts (Regras Isoladas de Consistência)"]
        AUD_Conf["confianca.ts (Propagação de Confiança)"]
    end

    subgraph ModuloFachada ["Fachada de Retrocompatibilidade (src/lib/calculator/)"]
        CALC_Facade["calculator.ts (calcularQuantitativos)"]
    end

    %% Conexões
    C_Upload -->|POST /api/extract| API_Extract
    API_Extract --> MW_Guard
    MW_Guard --> MW_RateLimit
    API_Extract --> IA_Extract

    IA_Extract --> IA_Client
    IA_Extract --> IA_Prompt
    IA_Extract --> IA_Schema

    API_Extract --> QUANT_Core
    API_Extract --> COMP_Core
    API_Extract --> AUD_Core

    QUANT_Core --> QUANT_Geom
    COMP_Core --> COMP_Cat
    COMP_Core --> COMP_Acab
    AUD_Core --> AUD_Regras
    AUD_Core --> AUD_Conf

    CALC_Facade -.-> QUANT_Core
    CALC_Facade -.-> COMP_Core

    %% Fronteira Arquitetural
    classDef iaBoundary fill:#e0f2fe,stroke:#0284c7,stroke-width:2px;
    classDef quantBoundary fill:#dcfce7,stroke:#16a34a,stroke-width:2px;
    classDef compBoundary fill:#fef3c7,stroke:#d97706,stroke-width:2px;
    classDef audBoundary fill:#f3e8ff,stroke:#9333ea,stroke-width:2px;
    classDef secBoundary fill:#fee2e2,stroke:#dc2626,stroke-width:2px;

    class ModuloExtrator iaBoundary;
    class ModuloQuantificador quantBoundary;
    class ModuloCompositor compBoundary;
    class ModuloAuditor audBoundary;
    class ServidorNext secBoundary;
```

---

## 7. Rastreabilidade com o PRD e Convenções

| Elemento UML | Mapeamento no PRD | Implementação no Código |
| :--- | :--- | :--- |
| **Casos de Uso** | Seção 2 (Perfis de Usuário e RBAC) | `app/api/extract/route.ts`, `src/components/dashboard/` |
| **Classes e Domínio** | Seção 4 (RF-03 a RF-12) | `src/types/extraction.ts`, `calculo.ts`, `material.ts`, `auditor.ts` |
| **Entidade-Relacionamento** | Seção 3 (Ciclo de Vida e Retenção) | Supabase migrations (planejadas Fase 3) / `auth.users` |
| **Sequência** | Seção 1.1 e 5 (RNF-01 a RNF-05) | `/api/extract` + `request-guard.ts` + `extract.ts` + `calculator.ts` |
| **Componentes** | Premissa 1.1 (A IA apenas lê; quem calcula é o código) | Desacoplamento entre `src/lib/ia/` e `src/lib/calculator/` |
