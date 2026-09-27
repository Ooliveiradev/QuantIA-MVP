# 📐 Diretrizes de Identidade Visual, Logotipo e Design System — QuantIA

> **Conceito Canônico:** _"Precision Engineering CAD meets Modern SaaS"_
> **Status:** Documentação Oficial de Marca, UI/UX e Ativos Visuais  
> **Versão:** 2.0.0  
> **Referência Cruzada:** Veja também o [`docs/MANUAL-IDENTIDADE-VISUAL.md`](./MANUAL-IDENTIDADE-VISUAL.md) para especificações exclusivas de branding e ativos de marca.

## Decisão de interface da Issue #150

O manual estabelece o **Blueprint Dark** como expressão da marca. Para trabalho prolongado com tabelas, o app usa por padrão uma tela clara técnica (`#f4f7fa`) e painéis brancos; hero e áreas de marca usam o Blueprint Dark (`#0b1120`). A classe `.dark` oferece uma variante escura completa com superfícies slate (`#1e293b`). Nenhuma cor do manual foi interpretada como obrigação de manter o app inteiro escuro. Os tokens ativos estão em [`src/app/globals.css`](../src/app/globals.css); este capítulo prevalece sobre os valores ilustrativos antigos nas seções seguintes.

### Fundação aplicável

| Elemento    | Regra                                                                                                                                                                                                                                                                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tipografia  | Geist Sans para títulos e corpo; Geist Mono para grandezas, fórmulas e números. `font-variant-numeric: tabular-nums` em `.data-value`; unidades em `.data-unit`. Escala: 12px metadados, 14px tabela/corpo compacto, 16px corpo, 20–24px títulos de seção e 32–48px hero no app, até 60px na landing. Texto corrido usa entrelinha 1,5–1,75. |
| Larguras    | Conteúdo até `76rem`, texto longo até `44rem`, respiro lateral `clamp(1rem, 3vw, 2.5rem)` via `.page-container` e `.reading-container`. Abaixo de 768px, painéis em uma coluna e tabelas roláveis horizontalmente, sem cortar unidades.                                                                                                      |
| Espaçamento | Escala de 4px: 4/8/12/16/24/32/48/64. Cards usam 16–24px internos; seções, 48–64px. Evitar densidade de dashboard na landing.                                                                                                                                                                                                                |
| Bordas      | 1px estrutural `--border`, raio padrão `0.625rem`; evitar sombras fortes, exceto em referência de hero/login. Grade de 32px a 20% de `#334155` só em `.blueprint-panel`.                                                                                                                                                                     |
| Tabelas     | Linha mínima de 44px (`--table-row-height`), célula com 10px vertical e 12px horizontal, cabeçalho com texto, números alinhados visualmente por dígitos tabulares. A rolagem horizontal mantém informação e rótulos completos.                                                                                                               |
| Ações       | Primária em azul slate, sem associação semântica com validação. Hover altera a superfície; foco visível é contorno de 2px com deslocamento de 2px; desabilitado mantém texto legível e não simula ação disponível.                                                                                                                           |
| Movimento   | No app, feedback curto de estado. Na landing (#155), entrada sequenciada e revelação única, sem loops ou parallax; conteúdo legível sem animação. `prefers-reduced-motion` elimina movimento e cancela animações ativas.                                                                                                                     |

### Cores semânticas e estados

| Estado          | Claro                                    | Escuro                    | Representação obrigatória                                                                                                            |
| --------------- | ---------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Foco            | `#176088`                                | `#7dd3fc`                 | Contorno de 2px em links, botões, entradas e controles por teclado.                                                                  |
| Auditoria       | `#855400` sobre `#fff3d8`                | `#fbbf49` sobre `#49351a` | Ícone `warning`, texto explicativo e próxima ação. Âmbar não significa erro de software.                                             |
| Êxito/validação | `#106b4b` sobre `#e5f6ee`                | `#6ee7b7` sobre `#123d35` | Ícone `check_circle` e palavra explícita como “Revisado”. Nunca afirmar que o projeto inteiro está correto por uma checagem isolada. |
| Erro            | `#b42331` sobre `#fde9eb`                | `#ff929a` sobre `#49232d` | Ícone `error`, causa compreensível e saída possível.                                                                                 |
| Em curso        | Texto neutro e indicador de progresso    | Mesmo padrão              | `role="status"` no texto que muda; não atribuir percentual sem medição real.                                                         |
| Vazio           | Ícone neutro, instrução e formato aceito | Mesmo padrão              | Nenhum alerta de auditoria em ausência de dado inicial.                                                                              |

Os pares de texto/superfície semânticos e texto geral/fundo foram verificados para WCAG AA em texto normal (mínimo 4,5:1); bordas funcionais e foco usam contraste mínimo de 3:1 contra a superfície adjacente. Ícones são auxiliares: a interpretação não depende só da cor.

### Componentes e composição

`BrandLogo` combina o símbolo vetorial e o nome com variante para fundo escuro. `StatusBadge` exige um rótulo textual fornecido pelo chamador e aplica ícone/cor consistentes. `DataValue` formata números em `pt-BR` e mantém a unidade separada e legível. Os componentes ficam em `src/components/brand/`, sem modificar os primitivos gerados em `src/components/ui/`. Ícones de controles continuam exclusivamente no componente `<Icon />` (Material Symbols); o SVG de marca é um ativo, não um ícone de controle.

A rota [`/design-reference`](../src/app/design-reference/page.tsx) reúne composições **estáticas e fictícias** para revisar desktop e celular: entrada vazia, processamento e erro; dashboard com alerta, indicadores e tabela; login da beta; hero da landing. Ela não processa arquivo nem autentica. Os componentes futuros das issues #151, #152, #153 e #155 devem tomar essas composições como referência e conectar ações reais, preservando significado técnico. A rota não é indexável.

### Capturas para a landing (#154)

1. Usar somente amostras sintéticas e conferir que nenhum nome, endereço, proprietário, PDF, chave, URL privada, metadado ou identificador de sessão apareça na captura. Anonimizar por substituição antes de capturar, nunca cobrir dados reais com uma tarja que possa ser removida.
2. Usar o tema claro do app para mostrar tabelas; reservar Blueprint Dark para moldura/hero. Não alterar cor de alerta ou sucesso para harmonizar a peça.
3. Capturar em viewport desktop de 1440×900 e celular de 390×844, a 1× ou 2×, sem recortar título, alerta, unidade ou CTA. Exportar PNG ou WebP legível, com largura final mínima de 1200px para desktop e 780px para celular a 2×.
4. Incluir “**Demonstração com dados fictícios**” dentro do enquadramento visível, próximo aos números. Se o recorte tirar o aviso, recolocá-lo como texto real da peça, não apenas em `alt` ou legenda distante.
5. Revisar contraste, foco, rolagem de tabelas e recortes de texto nos dois tamanhos antes da exportação. A captura ilustra a interface; não prova a precisão da leitura de PDFs.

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
