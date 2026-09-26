# 📐 Diretrizes de Identidade Visual, Logotipo e Design System — QuantIA

> **Conceito Canônico:** _"Precision Engineering CAD meets Modern SaaS"_
> **Status:** Documentação Oficial de Marca, UI/UX e Ativos Visuais  
> **Versão:** 2.0.0

## Implementação da marca na interface — Issue #150

O símbolo original deste manual está disponível como [`public/quantia-mark.svg`](../public/quantia-mark.svg) para superfícies claras e [`public/quantia-mark-on-dark.svg`](../public/quantia-mark-on-dark.svg) para Blueprint Dark. Ambos usam a base 32×32, cantoneiras e eixo central descritos abaixo. O vértice ativo recebe esmeralda; o contraste dessa cor é ajustado em fundo claro/escuro. O componente [`BrandLogo`](../src/components/brand/brand-logo.tsx) combina símbolo e assinatura nominal sem SVG inline nos controles.

O produto usa fundo técnico claro como padrão para leitura de dados. Blueprint Dark é reservado à marca, hero, login de referência e ao tema escuro completo. Na interface, o verde significa êxito ou validação específica, nunca precisão universal nem homologação da obra. Âmbar sinaliza item que exige conferência. Ações primárias usam azul slate; assim, o verde não se torna um CTA decorativo. Os tokens, contrastes e aplicações estão decididos em [`DESIGN-SYSTEM.md`](./DESIGN-SYSTEM.md).

Não colocar a marca sobre fotografia ou desenho sem uma superfície sólida que preserve contraste e sua zona de proteção. Para dimensões abaixo de 20px, usar o isotipo apenas quando a cruzeta central continuar nítida; caso contrário, preparar variante específica sem a cruzeta antes de publicar o favicon.

---

## 1. Manifesto e Pilares de Identidade

O **QuantIA** é uma plataforma de apoio ao levantamento para profissionais da construção que precisam conferir dados e cálculos com rastreabilidade. A comunicação visual da marca rompe deliberadamente com o padrão estético de "IAs genéricas" (degradês roxos etéreos, formas orgânicas flutuantes ou ilustrações abstratas sem função).

O design visual apoia-se em um equilíbrio deliberado entre duas forças complementares:

```
+------------------------------------+------------------------------------+
|     A FORÇA DA ENGENHARIA CIVIL    |       A FORÇA DO SAAS MODERNO      |
|         (Solidez & Rigor)          |       (Agilidade & Foco)           |
+------------------------------------+------------------------------------+
| • Precisão milimétrica de cotas    | • Fluidez e densidade de telas     |
| • Fórmulas determinísticas auditáveis| • Ergonomia visual (Dark Mode real)|
| • Estrutura em malha técnica (CAD) | • Microinterações rápidas e limpas |
| • Rastreabilidade normativa SINAPI | • Contraste acessível (WCAG AA)    |
+------------------------------------+------------------------------------+
```

---

## 2. Paleta Cromática Funcional

A paleta cromática do QuantIA reflete o ambiente de prancheta técnica digital, combinando a sobriedade do slate de alta densidade com sinalizadores funcionais de validação, alerta e perdas paramétricas.

### 2.1 Tokens Principais

| Papel Visual              | Nome do Token       | Hex       | OKLCH (Tailwind v4)         | Aplicação e Significado Técnico                                                                         |
| :------------------------ | :------------------ | :-------- | :-------------------------- | :------------------------------------------------------------------------------------------------------ |
| **Fundo Primário**        | `Blueprint Dark`    | `#0B1120` | `oklch(0.145 0 0)`          | Base imersiva profunda. Evita o preto puro, remetendo a interfaces de CAD e terminais de alta precisão. |
| **Superfície / Cards**    | `Surface Slate`     | `#1E293B` | `oklch(0.180 0 0)`          | Elevação para cartões de métricas, cabeçalhos de tabela e modais de auditoria.                          |
| **Linhas e Malhas**       | `Grid Steel`        | `#334155` | `oklch(0.300 0 0)`          | Divisores de alta precisão (1px), malhas pontilhadas e guias de alinhamento ortogonal.                  |
| **Texto Primário**        | `Technical Chalk`   | `#F8FAFC` | `oklch(0.985 0 0)`          | Títulos, valores-chave e cotas de destaque. Máximo contraste e nitidez.                                 |
| **Texto Secundário**      | `Muted Blueprint`   | `#94A3B8` | `oklch(0.708 0 0)`          | Unidades de medida, referências de normas (ex: SINAPI), rótulos e metadados.                            |
| **Sucesso / Validação**   | `Emerald Precision` | `#10B981` | `oklch(0.620 0.17 145)`     | Confirmação de uma etapa ou verificação específica, sem declarar o projeto inteiro correto.             |
| **Auditoria / Alerta**    | `Audit Amber`       | `#F59E0B` | `oklch(0.750 0.15 75)`      | Avisos não-bloqueantes do Agente Auditor (cômodo sem cota, área ambígua).                               |
| **Erro / Inconsistência** | `Destructive Coral` | `#EF4444` | `oklch(0.577 0.245 27.325)` | Falha de parsing, PDFs corrompidos ou erros críticos de escala.                                         |

### 2.2 Regras de Uso da Cor

1. **Verde Esmeralda (`#10B981`) é funcional, não decorativo:** Usado para êxito de processamento ou validação específica. A ação primária da interface usa azul slate.
2. **Âmbar de Auditoria (`#F59E0B`) como elemento de confiança:** Não representa falha de software, mas sim a honestidade intelectual do sistema ao sinalizar cômodos não cotados na prancha.

---

## 3. Sistema Tipográfico

A tipografia é estruturada em uma hierarquia de três camadas para assegurar rápida absorção de texto e alinhamento de números decimais.

```
                  SISTEMA TIPOGRÁFICO QUANTIA
    ┌─────────────────────────────────────────────────────┐
    │ 1. DISPLAY / TÍTULOS: Geist Sans ou Space Grotesk   │
    │    Rigor geométrico, cantos técnicos e impacto      │
    ├─────────────────────────────────────────────────────┤
    │ 2. INTERFACE / CORPO: Inter                         │
    │    Alta legibilidade neutra para longas jornadas    │
    ├─────────────────────────────────────────────────────┤
    │ 3. DADOS / COTAS: JetBrains Mono ou Geist Mono      │
    │    Obrigatório: tabular-nums para áreas e insumos   │
    └─────────────────────────────────────────────────────┘
```

### 3.1 Especificações por Camada

1. **Display & Títulos Técnicos (`Geist Sans` ou `Space Grotesk`):**
   - **Pesos:** SemiBold (600), Bold (700).
   - **Uso:** Capas de posts no Instagram, cabeçalhos de dashboards, títulos de seções institucionais.
   - **Estilo:** Traço firme, proporção geométrica e presença de vanguarda tecnológica.

2. **Interface & Texto Corrido (`Inter`):**
   - **Pesos:** Regular (400), Medium (500).
   - **Uso:** Explicações conceituais, legendas, documentações e mensagens do sistema.
   - **Regra:** Espaçamento ótico padrão para densidade de leitura confortável em sessões prolongadas de trabalho orçamentário.

3. **Cálculo, Cotas e Dados Numéricos (`JetBrains Mono` ou `Geist Mono`):**
   - **Pesos:** Regular (400), SemiBold (600).
   - **Uso:** **Obrigatório** para áreas ($m^2$), coeficientes de perda ($8\%$), consumos de argamassa/rejunte e fórmulas da Memória de Cálculo.
   - **Regra Técnica Inegociável:** Sempre renderizado com a propriedade OpenType `tabular-nums` (ou classe Tailwind `tabular-nums`) para garantir que os separadores decimais e colunas de tabelas permaneçam perfeitamente alinhados verticalmente.

---

## 4. Logotipo Oficial: "Bounding Box & Eixos de Precisão"

O símbolo oficial da QuantIA traduz a premissa central da ferramenta: **a visão computacional que enquadra e lê a prancha, ancorada pelo rigor métrico do cálculo de engenharia.**

```
        ┌────┐             ┌────┐
        │ TL │             │ TR │
        └────┘             └────┘
                  ┼ (Eixo CAD)
        ┌────┐             ┌────┐
        │ BL │             └────┴──── [Vértice Ativo: Emerald]
        └────┘
```

### 4.1 Anatomia do Símbolo

- **Cantoneiras Angulares (Bounding Box):** Quatro cantoneiras a 90° dispostas nos cantos externos de um quadrado virtual de base $32 \times 32\,\text{px}$. Representam o escaneamento ativo de ambientes pelo Agente Extrator.
- **Eixo Central (Snap de Precisão):** Uma cruzeta métrica simétrica (`+`) no centro geométrico, simbolizando o ponto de ancoragem e cota técnica de softwares CAD.
- **Vértice Ativo (Emerald Precision):** A cantoneira inferior direita recebe acabamento em **Emerald Precision** (`#10B981`), indicando a passagem da leitura para a conferência do cálculo, sem sugerir homologação automática.

### 4.2 Wordmark e Assinatura Nominal

A assinatura verbal combina dois pesos tipográficos para gerar distinção semântica imediata:

$$\text{\textbf{Quant}} \quad + \quad \text{\textbf{\color{#10B981}IA}}$$

- **`Quant`**: Tipografia **Geist Sans Medium** (500) em tom neutro (`#F8FAFC` no Dark / `#0B1120` no Light). Representa a quantificação analítica e o volume de materiais.
- **`IA`**: Tipografia **Geist Sans Bold** (700) em caixa alta e na cor **Emerald Precision** (`#10B981`). Identifica a etapa de leitura assistida dos documentos.

### 4.3 Variações de Lockup

1. **Lockup Primário (Horizontal):**
   - Símbolo à esquerda + Wordmark `QuantIA` alinhado ao centro vertical.
   - Uso: Navbar da plataforma, relatórios técnicos emitidos, cabeçalhos de propostas.
2. **Lockup Secundário (Vertical / Empilhado):**
   - Símbolo centralizado no topo + Wordmark `QuantIA` abaixo + Descriptor `PRECISION ENGINEERING CAD MEETS MODERN SAAS`.
   - Uso: Splash screens, capas de apresentações e documentos de engenharia.
3. **Isotipo Isolado:**
   - Apenas o símbolo em enquadramento quadrado ou circular.
   - Uso: Favicon (`16x16`, `32x32`), ícone de aplicativo (PWA), foto de perfil do Instagram e avatar do GitHub.

### 4.4 Zona de Proteção e Escala Mínima

- **Zona de Segurança:** Espaçamento livre ao redor da marca equivalente a $X$, sendo $X$ a espessura da cantoneira angular. Nenhum elemento gráfico deve invadir esta margem.
- **Redução Mínima do Lockup Completo:** $120\,\text{px}$ de largura em telas digitais.
- **Redução Mínima do Isotipo:** $16\,\text{px}$ (em tamanhos $\le 20\,\text{px}$, a cruzeta central pode ser suprimida para preservar nitidez máxima).

---

## 5. Elementos Gráficos e Gramática Visual

Para construir um ecossistema gráfico proprietário, as interfaces e peças de comunicação devem seguir estes padrões:

### 5.1 Malha Métrica (Digital Blueprint Grid)

- **Visual:** Linhas de grade finas (`1px`) em cor `Grid Steel` (`#334155`) com opacidade calibrada entre `10%` e `20%` sobre o fundo `Blueprint Dark`.
- **Variação Pontilhada:** Matrizes de pontos equidistantes espaçados a cada `24px` ou `32px`, evocando papel milimetrado ou pranchas técnicas de arquitetura.

### 5.2 Miras de Precisão e Guias de Cota

- Inserção de cruzetas de precisão (`+`) nas quatro quinas de cards de dados, banners ou mockups.
- Linhas guias horizontais e verticais com pontas de flecha de cota técnica indicando dimensões ou caixas delimitadoras (_bounding boxes_).

### 5.3 Cantos e Superfícies

- **Raio de Borda (Border Radius):** Padrão industrial de `0.5rem` a `0.625rem` (`rounded-lg` / 8–10px). Evita cantos excessivamente arredondados para preservar a seriedade técnica.
- **Bordas Estruturais:** Bordas sólidas e finas de `1px` em todas as superfícies elevadas para delimitação cirúrgica de dados.

---

## 6. Iconografia Canônica

Conforme definido na arquitetura de código do projeto:

- **Fonte Oficial:** **Google Material Symbols (Outlined)** exclusivamente.
- **Diretriz de Marca:** É vedado o uso de bibliotecas díspares (como Feather, Lucide ou FontAwesome) para preservar a uniformidade dos traços (stroke width constante de 1.5px / 2.0px).
- **Componente Canônico:** Renderizado exclusivamente via `<Icon name="..." />` (`src/components/ui/icon.tsx`).

| Ação / Contexto          | Nome do Ícone (Material Symbols) | Significado Visual                            |
| :----------------------- | :------------------------------- | :-------------------------------------------- |
| Arquitetura / Planta     | `architecture`                   | Representação de projetos técnicos e pranchas |
| Validação específica     | `verified`                       | Verificação concluída para o item indicado    |
| Alerta de Inconsistência | `warning`                        | Dados omitidos na prancha que exigem atenção  |
| Tabela Orçamentária      | `table_chart`                    | Matriz de consumo de insumos                  |
| Memória de Cálculo       | `calculate`                      | Exibição de deduções matemáticas formais      |

---

## 7. Diretrizes para Redes Sociais (Instagram)

Ao planejar o feed e stories para a QuantIA, a composição gráfica deve obedecer às seguintes regras:

1. **Predomínio Dark Mode:** Fundos em `#0B1120` com elementos em `#1E293B`, transmitindo maturidade técnica imediata.
2. **Cotas Visuais Reais:** Utilizar trechos de plantas arquitetônicas vetorizadas reais sobrepostas a caixas de dados com tipografia monoespaçada.
3. **Alto Contraste Textual:** Títulos curtos e contundentes em `Space Grotesk` ou `Geist Sans` com palavras-chave destacadas em `Emerald Precision` (`#10B981`).
4. **Sem Ruído Decorativo:** Cada elemento gráfico (linhas, cruzetas, grades) deve simular um instrumento de medição ou auditoria de obra, nunca mero ornamento.
