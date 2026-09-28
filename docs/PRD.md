# Product Requirements Document (PRD) — QuantIA

> **Backend histórico:** este PRD registra premissas anteriores à migração
> para Firebase. As menções a Supabase, PostgreSQL, RLS e Storage descrevem
> planejamento anterior. O fluxo ativo está em [Acesso à beta](BETA-ACESSO.md)
> e [Arquitetura](ARCHITECTURE.md); a modelagem futura precisa ser revista.

| Metadado | Detalhe |
| :--- | :--- |
| **Documento** | Especificação Formal de Requisitos de Produto (PRD) |
| **Versão** | 1.1.0 |
| **Status** | Aprovado para Fase 1 (MVP) / Planejamento da Fase 2 |
| **Data de Emissão** | 11 de Setembro de 2026 |
| **Autor Original** | Danilo Ribeiro (Ooliveiradev) |
| **Revisão Técnica** | Antigravity Agentic Pair (QA & Software Architecture) |
| **Repositório** | `Ooliveiradev/QuantIA-MVP` |

---

## Histórico de Revisões

| Versão | Data | Autor | Descrição das Alterações |
| :--- | :--- | :--- | :--- |
| **1.0.0** | 15/08/2026 | Danilo Ribeiro | Versão inicial preliminar embutida no `README.md` com foco no MVP de acabamentos. |
| **1.1.0** | 11/09/2026 | Danilo Ribeiro / Equipe | Extração autônoma formal (Issue #58). Inclusão do modelo multiusuário, matriz de acessos, ciclo de vida e retenção de plantas (LGPD), requisitos rastreáveis (`RF-xx` e `RNF-xx`), critérios de validação do dataset real e decisão arquitetural lido × derivado. |

---

## 1. Visão Geral do Produto e Proposta de Valor

O **QuantIA** é uma plataforma SaaS projetada para automatizar e auditar o levantamento quantitativo de materiais (*material takeoff*) na construção civil a partir de plantas baixas em formato PDF.

O processo tradicional de levantamento quantitativo é manual, moroso e altamente vulnerável a erros humanos de interpretação, escalonamento e digitação. Embora ferramentas BIM (Building Information Modeling) ofereçam quantificação automatizada, a esmagadora maioria do mercado brasileiro de projetos ainda transaciona pranchas bidimensionais em PDF.

O QuantIA preenche essa lacuna conectando Inteligência Artificial multimodal para extração de anotações técnicas e um motor matemático determinístico para geração das listas de materiais comerciais e memórias de cálculo auditáveis.

### 1.1. A Premissa Fundamental da Arquitetura

> **A IA apenas lê; quem calcula é o código determinístico.**
> 
> - O **Agente Extrator** (`src/lib/ia/`) é restrito à leitura visual e textual dos dados expressamente escritos na prancha arquitetônica. A IA está expressamente proibida de calcular, somar áreas ou inferir escalas gráficas.
> - O **Motor de Cálculo** (`src/lib/calculator/`) executa 100% da matemática, aplicando fatores de perda, índices de consumo oficiais (SINAPI/TCPO) e regras de arredondamento.
> - Toda quantidade gerada possui uma **Memória de Cálculo** rastreável, permitindo ao orçamentista verificar de onde cada número se originou.

Para a especificação exata de quais materiais são extraídos, quais exigem documentos complementares e quais não são quantificáveis em planta baixa, consulte o documento normativo de delimitação de escopo: **[Mapa de Cobertura de Materiais (docs/COBERTURA-MATERIAIS.md)](./COBERTURA-MATERIAIS.md)**.

---

## 2. Perfis de Usuário e Matriz de Acesso (RBAC)

Para sustentar a evolução da plataforma e o isolamento seguro dos dados de projeto, o QuantIA estabelece três perfis formais de atuação:

| Perfil | Descrição e Propósito | Contexto de Execução |
| :--- | :--- | :--- |
| **Visitante (Anônimo)** | Usuário experimental avaliando o produto na página pública. | Sem autenticação; processamento transitório e efêmero em memória. |
| **Orçamentista (Autenticado)** | Engenheiro, arquiteto ou orçamentista profissional com conta registrada. | Sessão autenticada via Supabase Auth (JWT); acesso a histórico e dados próprios. |
| **Administrador** | Responsável técnico e de sustentação da plataforma. | Autenticação reforçada com papel `admin`; controle de parâmetros globais. |

### 2.1. Matriz de Permissões por Ação

| Ação do Sistema | Visitante (Anônimo) | Orçamentista (Autenticado) | Administrador |
| :--- | :---: | :---: | :---: |
| Upload e extração avulsa de PDF | Sim (limitado a 10 MB e 5 req/min) | Sim (limite regular de cota) | Sim |
| Visualização de resultados e memória de cálculo em tela | Sim (sessão local) | Sim | Sim |
| Edição em memória de ambientes extraídos | Sim | Sim | Sim |
| Persistência e histórico de projetos | Não | Sim (armazenamento vinculado ao `user_id`) | Sim (todos os projetos sob demanda auditada) |
| Exportação de orçamentos (CSV, XLSX, PDF) | Não | Sim | Sim |
| Reportar divergência / erro de leitura na prancha | Sim | Sim | Sim |
| Gestão do catálogo global de materiais (SINAPI/TCPO) | Não | Não (apenas customizações locais na Fase 3) | Sim |
| Visualização de logs de auditoria e métricas de consumo de IA | Não | Não | Sim |
| Configuração de regras de Rate Limiting e chaves de API | Não | Não | Sim |

---

## 3. Ciclo de Vida e Retenção de Dados (Plantas e LGPD)

Projetos arquitetônicos carregados por clientes contêm informações confidenciais, incluindo nomes de proprietários no selo/carimbo, endereço da obra, anotações de condomínio e direitos autorais do projetista. O QuantIA adota diretrizes estritas de privacidade e conformidade com a LGPD (Lei Geral de Proteção de Dados):

### 3.1. Tratamento Efêmero no MVP (Fase 1)

1. **Ingestão Transitória em Memória**: O arquivo PDF enviado via upload é processado diretamente como buffer em memória no endpoint `/api/extract`.
2. **Ausência de Armazenamento em Disco**: O servidor do Next.js **não grava** o PDF em sistema de arquivos local ou armazenamento temporário compartilhado.
3. **Comunicação com o Provedor de IA**: O buffer do PDF é convertido em payload Base64 e despachado via TLS para a API do Google Gemini. Conforme as diretrizes corporativas da API de inferência, os dados do payload da requisição não são utilizados para retreino público de modelos.
4. **Descarte Imediato**: Após o término da extração estruturada pelo Gemini e execução do motor de cálculo, o buffer é desalocado pelo coletor de lixo do Node.js.

### 3.2. Ciclo de Vida Persistente na Fase 2 e Fase 3

1. **Upload Seguro**: Transferência direta para balde privado no Supabase Storage via URLs pré-assinadas (*presigned URLs*).
2. **Criptografia**: Criptografia de dados em trânsito (TLS 1.3) e em repouso (AES-256 no Supabase Storage).
3. **Isolamento RLS**: Tabelas de projetos e arquivos são rigidamente restritas pelo ID do proprietário (`auth.uid() = user_id`).
4. **Política de Retenção e Expiração**:
   - Plantas e extrações são arquivadas por período parametrizado pelo usuário (padrão: 90 dias após conclusão da concorrência).
   - Rotina automatizada de expiração (*purge job*) para expurgar arquivos físicos não utilizados.
5. **Direito ao Esquecimento (Art. 18 LGPD)**: O usuário autenticado possui botão de ação direta para expurgar permanentemente qualquer projeto, seus anexos e memórias de cálculo de forma irrecuperável.
6. **Controle de Repositório**: É expressamente proibido versionar plantas de clientes ou amostras comerciais no Git (`dataset/**/*.pdf` permanece listado no `.gitignore`).

---

## 4. Requisitos Funcionais (RF)

| Identificador | Módulo | Descrição do Requisito | Critério de Aceite |
| :--- | :--- | :--- | :--- |
| **RF-01** | Ingestão | O sistema deve aceitar upload de arquivos no formato `.pdf` via arrastar-e-soltar (*Drag & Drop*) ou seletor de arquivos. | Rejeitar extensões que não sejam PDF; limitar o tamanho máximo a 10 MB por arquivo; validar MIME type `application/pdf`. |
| **RF-02** | Ingestão | O sistema deve apresentar indicador de progresso com estágios explícitos durante a requisição. | Exibir transições visuais claras: "Enviando arquivo...", "Analisando planta com IA...", "Calculando materiais..." e "Concluído". |
| **RF-03** | Extração IA | O Agente Extrator deve invocar o modelo Google Gemini com prompt antialucinação estrito (v3). | O prompt deve exigir categoricamente que apenas áreas e nomes explicitamente grafados sejam extraídos, proibindo cálculo por escala visual. |
| **RF-04** | Extração IA | O Agente Extrator deve forçar saída estruturada (*Structured Output*) garantida por JSON Schema. | O payload de retorno deve aderir estritamente ao schema de `ExtractionResult`, contendo `projeto` e a lista de `ambientes`. |
| **RF-05** | Extração IA | Cada ambiente extraído deve capturar metadados de localização e tipologia quando presentes. | Extrair `nome`, `area_m2`, `tipo_acabamento_informado`, `pagina_origem` (1-indexada) e `pavimento`. |
| **RF-06** | Calibração | O sistema deve computar um índice determinístico de confiança para cada ambiente extraído. | Atribuir `alta`, `media` ou `baixa` via função pura `calcularConfiancaAmbiente()`, sem delegar a pontuação de confiança à própria IA. |
| **RF-07** | Auditoria | O Agente Auditor deve inspecionar a saída da extração antes do cálculo e emitir alertas não-bloqueantes. | Identificar ambientes sem área (`area_m2: null`) e emitir inconsistência do tipo `AREA_AUSENTE` com mensagem legível ao usuário. |
| **RF-08** | Motor de Cálculo | O Motor de Cálculo determinístico deve computar áreas brutas e áreas com perda agrupadas por acabamento. | Aplicar fórmula `areaTotal * (1 + perdaPadrao)` utilizando o índice oficial do material correspondente. |
| **RF-09** | Motor de Cálculo | O sistema deve calcular o consumo de argamassa colante sobre a área com perda aplicada. | Aplicar consumo padrão oficial (ex.: 5,00 kg/m² para ACIII, conforme SINAPI/TCPO). |
| **RF-10** | Motor de Cálculo | O sistema deve calcular o consumo de rejunte sobre a área com perda aplicada. | Aplicar consumo padrão oficial (ex.: 0,50 kg/m², conforme especificação técnica). |
| **RF-11** | Biblioteca | Toda composição de material deve possuir procedência rastreável e data de vigência. | O catálogo em `composicoes.ts` deve registrar `fonte` (ex.: "SINAPI / Caixa", "TCPO PINI") e `dataAtualizacao`. |
| **RF-12** | Memória | Cada item quantificado deve gerar uma Memória de Cálculo textual, detalhada e auditável. | A string de memória deve explicitar a soma das áreas dos ambientes vinculados, percentual de perda, índice de consumo e fonte do parâmetro. |
| **RF-13** | Dashboard | A interface gráfica deve apresentar a tabela quantitativa e o card de resumo geral. | Exibir área total apurada, cards de alertas do auditor, tabela com Material, Unidade, Quantidade e botão para expandir a memória de cálculo. |
| **RF-14** | Interatividade | O usuário deve poder revisar e editar manualmente os dados dos ambientes na interface. | Permitir ajuste de área e acabamento antes ou após o cálculo inicial, recalculando as quantidades em tempo real. |
| **RF-15** | Benchmarking | O sistema deve incluir suíte de validação contínua baseada em dataset de projetos reais e gabaritos. | Executar `npm run validar:dataset` gerando relatório tabular de divergência de leitura e acurácia de composição. |

---

## 5. Requisitos Não Funcionais (RNF)

| Identificador | Categoria | Descrição do Requisito | Critério de Aceite |
| :--- | :--- | :--- | :--- |
| **RNF-01** | Segurança | A rota de extração `/api/extract` deve possuir proteção contra abuso via Rate Limiting. | Implementar algoritmo de janela deslizante em memória com limite de 10 req/min por IP. Retornar status HTTP 429 com cabeçalho `Retry-After`. |
| **RNF-02** | Segurança | Todas as respostas HTTP da aplicação devem conter cabeçalhos de segurança defensivos (*Security Headers*). | Configurar HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` e CSP em modo `Report-Only` (bloqueio total via `CSP_ENFORCE=true`). |
| **RNF-03** | Segurança | Nenhuma credencial privada ou chave de API de servidor pode ser exposta ao bundle do cliente. | A chave `GEMINI_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY` devem ser restritas ao ambiente do Node.js. Garantir 0 ocorrências via `npm run security:bundle` e Gitleaks no CI. |
| **RNF-04** | Segurança | O acesso aos dados no banco relacional Supabase deve ser protegido por Row Level Security (RLS). | Nenhuma consulta a tabelas de usuário pode ser realizada sem o filtro e a checagem obrigatória de `auth.uid() = user_id`. |
| **RNF-05** | Performance | A rota `/api/extract` deve suportar o ciclo de extração multimodal do Gemini sem abortos prematuros. | Configurar `export const maxDuration = 55` na rota Next.js, mantendo margem de segurança antes do teto de timeout de plataformas serveless (60s). |
| **RNF-06** | Acurácia | O motor de cálculo matemático não pode apresentar desvios ou imprecisões de ponto flutuante. | 0,0% de erro de composição matemática comprovado em testes unitários e no dataset de validação. |
| **RNF-07** | Qualidade | Todo código submetido à branch principal deve satisfazer rigorosamente a política de qualidade. | 100% de testes unitários passando no Vitest, zero erros de ESLint, build limpo do Next.js sem falhas de tipagem e diagnóstico aprovado no React Doctor. |
| **RNF-08** | Portabilidade | A aplicação e seus scripts de validação devem operar indistintamente em Windows, macOS e Linux. | Forçar resolução `ipv4first` no DNS do Node.js para prevenir congelamento de chamadas HTTPS IPv6 à API do Gemini em ambientes Windows. |
| **RNF-09** | Resiliência | Erros provenientes da API de IA (exaustão de cota, timeout, modelo indisponível) devem ser tratados com elegância. | O sistema deve capturar códigos de erro HTTP 429/503 do provedor de IA e retornar payload amigável ao usuário final sem travar a interface. |
| **RNF-10** | Usabilidade | A interface deve apresentar design responsivo e compatibilidade com normas de acessibilidade. | Conformidade com diretrizes WCAG 2.1 nível AA para contraste e uso de ícones canônicos Material Symbols via componente `<Icon />`. |
| **RNF-11** | Manutenibilidade | O catálogo de composições deve ser estruturado de forma desacoplada para facilitar migração futura a banco de dados. | Entidades de material modeladas como registros independentes com `consumoPorUnidade`, `perdaPadrao`, `fonte` e `dataAtualizacao`. |
| **RNF-12** | Observabilidade | Disparos de violações de CSP e erros na rota de API devem ser rastreados com logs estruturados. | Endpoint `/api/csp-report` habilitado para coleta de incidentes de injeção ou script não autorizado. |

---

## 6. Critérios de Acurácia e Dataset de Validação (Etapa 1 e Etapa 6)

A confiabilidade do QuantIA é validada empiricamente contra um conjunto fixo de **10 projetos arquitetônicos reais** depositados no diretório `dataset/`.

### 6.1. Metodologia de Avaliação

Cada projeto possui um arquivo `gabarito.json` com os quantitativos profissionais homologados. O script `scripts/validar-dataset.ts` executa a auditoria automática confrontando dois eixos fundamentais:

1. **Eixo de Leitura (Extração)**:
   - Mede se a IA conseguiu identificar os ambientes da prancha e extrair as áreas textuais sem alucinação.
   - Critério de aceite da Fase 1: Identificação de 100% dos ambientes com área explícita e desvio de leitura inferior a 5% em relação ao gabarito do selo/desenho.
2. **Eixo de Composição (Cálculo)**:
   - Mede se as perdas, consumos de argamassa e consumos de rejunte calculados pelo sistema coincidem com os padrões de engenharia.
   - **Baseline alcançado na Fase 1**: **0,0% de erro de composição** em todos os projetos que adotam as premissas SINAPI/TCPO.

---

## 7. Decisão Arquitetural: "Valor Lido × Valor Derivado"

Conforme documentado formalmente em `docs/ROADMAP.md`, existe uma tensão estrutural na engenharia de custos entre dados explicitamente escritos na prancha e dados que precisam ser calculados a partir de geometria:

> **O Dilema do Rodapé e do Perímetro**:
> Em uma planta baixa convencional, a área útil dos cômodos quase sempre vem expressa numericamente (ex.: "Quarto 1 — 12,50 m²"). O perímetro do ambiente, entretanto, quase nunca vem escrito — ele depende de medição de escala ou soma de cotas parciais de paredes.

Para preservar a disciplina antialucinação e a confiabilidade dos números:

- **Opção A (Adotada na Fase 1 - MVP)**:
  - Rodapé, reboco e outros itens que dependem estritamente de perímetro ficam fora do escopo automático da Fase 1.
  - O sistema calcula apenas revestimentos, argamassas e rejuntes atrelados à área superficial lida com alta certeza.
- **Opção B (Planejada para a Fase 2)**:
  - Criação formal da classe de dados `valor derivado`.
  - A interface passará a exibir explicitamente a procedência na coluna **Confiança**:
    - *Valor Lido*: Confiança Alta (extraído de texto direto na prancha).
    - *Valor Derivado*: Confiança Média/Auditável (derivado de cruzamento de cotas de paredes e descontos de esquadrias).

---

## 8. Planejamento das Fases do Produto

```mermaid
timeline
    title Ciclo de Evolução QuantIA
    Fase 1 (MVP - Concluída) : Extração de Pisos e Acabamentos
                            : Motor Determinístico e Memória de Cálculo
                            : Biblioteca com Fontes Oficiais (SINAPI/TCPO)
                            : Dataset de Validação com 10 Projetos Reais
                            : Checklist de Qualidade Rigoroso (Pre-merge)
    Fase 2 (Próximo Passo)   : Alvenaria e Paredes (Áreas Verticais)
                            : Desconto Automático de Esquadrias (Portas e Janelas)
                            : Levantamento de Blocos, Cimento, Areia e Reboco
                            : Introdução de Valores Derivados com Confiança
    Fase 3 (SaaS Completo)  : Multi-tenant com Supabase Auth e RLS
                            : Persistência de Projetos e Armazenamento S3/Storage
                            : Personalização da Biblioteca de Materiais pelo Usuário
                            : Exportação Avançada para Excel / OrçaFascil / SINAPI
```

---

## 9. Documentos de Referência e Links Cruzados

- [Estrutura de Pastas e Convenções](CONVENTIONS.md)
- [Arquitetura e Fluxo de Dados](ARCHITECTURE.md)
- [Modelagem Arquitetural UML](UML.md)
- [Roadmap da Metodologia em 7 Etapas](ROADMAP.md)
- [Relatório de Extraibilidade e AI Studio](EXTRAIBILIDADE.md)
- [Status da Epic #69](EPIC-69-STATUS.md)
- [Dataset de Validação e Gabaritos](../dataset/README.md)
