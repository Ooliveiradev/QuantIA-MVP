# Diretriz de Licenciamento: TCPO vs. SINAPI no QuantIA

| Metadado | Detalhe |
| :--- | :--- |
| **Documento** | Análise Jurídica e Arquitetural de Licenciamento de Bases de Composições |
| **Status** | **Aprovado / Canônico** |
| **Data de Homologação** | 13 de Setembro de 2026 |
| **Referência de Issues** | [#85](https://github.com/Ooliveiradev/QuantIA-MVP/issues/85), [#81](https://github.com/Ooliveiradev/QuantIA-MVP/issues/81) |
| **Normas Relacionadas** | Lei nº 9.610/1998 (Direitos Autorais), Decreto Federal nº 7.983/2013 |

---

## 1. Contexto e Motivação

A **Issue #85** estabelece a transição das constantes de cálculo do QuantIA para um **Banco de Composições Analíticas Versionado**. O setor da construção civil brasileira utiliza predominantemente duas referências consagradas de índices de consumo e composição unitária:

1. **SINAPI** (Sistema Nacional de Pesquisa de Custos e Índices da Construção Civil), mantido conjuntamente pela Caixa Econômica Federal e pelo IBGE.
2. **TCPO** (Tabela de Composições de Preços para Orçamentos), publicada pela Editora PINI.

Antes de qualquer importação de dados no repositório ou no banco de dados da aplicação, este documento formaliza a viabilidade jurídica e a decisão operacional adotada.

---

## 2. Análise Jurídica Comparativa

### 2.1 SINAPI (Caixa Econômica Federal / IBGE)
- **Natureza Jurídica**: Base pública federal oficial, regulamentada pelo Decreto nº 7.983/2013 como parâmetro obrigatório para orçamentos de obras públicas financiadas com recursos da União.
- **Distribuição e Acesso**: Os cadernos técnicos, composições analíticas e relatórios de insumos são publicados mensalmente de forma aberta e gratuita nos portais oficiais da Caixa e do IBGE.
- **Licenciamento**: Informação pública de domínio geral. Não há restrição de direitos autorais privados que impeça a leitura, conversão e utilização dos coeficientes técnicos dentro de ferramentas de software ou plataformas de engenharia.
- **Conclusão**: **Apto para incorporação nativa direta no QuantIA.**

### 2.2 TCPO (Editora PINI)
- **Natureza Jurídica**: Obra técnica e comercial privada protegida pela Lei Federal nº 9.610/1998 (Lei de Direitos Autorais).
- **Direitos de Propriedade**: A compilação, estruturação, metodologia e tabelas de produtividade da TCPO pertencem com exclusividade à Editora PINI.
- **Restrição de Redistribuição**: O licenciamento de uso de livros ou assinaturas digitais da TCPO concede direito de consulta e orçamentação ao profissional adquirente, **mas veda expressamente a redistribuição comercial, espelhamento massivo em banco de dados de terceiros ou incorporação nativa em software SaaS distribuído ao público** sem contrato comercial prévio de licenciamento corporativo (*OEM License*).
- **Risco Jurídico**: Versionar arquivos ou sementes com as tabelas completas da PINI no código-fonte ou no banco de dados do QuantIA expõe o produto a notificações extrajudiciais e litígios por violação de propriedade intelectual.
- **Conclusão**: **Inviável a incorporação nativa não autorizada no código ou banco público.**

---

## 3. Decisão Arquitetural Homologada

1. **Base Oficial Nativa**:
   - O QuantIA adota o **SINAPI oficial** como base nativa padrão, versionada mensalmente (`AAAA-MM`) e associada às unidades federativas (UFs).
2. **Suporte a TCPO via BYOL (Bring Your Own License)**:
   - O sistema provê a camada de **Parâmetros Próprios do Usuário** (`src/types/composicao.ts` e tabela `parametros_proprios_usuario`).
   - Usuários, engenheiros ou escritórios que possuam licença legal da TCPO podem inserir seus índices e coeficientes diretamente em suas configurações de orçamento.
   - Os coeficientes do usuário sobrepõem a referência pública, registrando na memória de cálculo:
     `"Composição Própria do Usuário (baseada em TCPO PINI informada pelo orçamentista)"`.
3. **Auditabilidade e Isenção de Risco**:
   - O QuantIA não versiona no Git nem distribui no banco tabelas proprietárias da Editora PINI.
   - Garante conformidade total com a Lei de Direitos Autorais e segurança jurídica para o negócio e para os clientes da plataforma.
