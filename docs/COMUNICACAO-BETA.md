# Comunicação da beta — verdade do produto, alegações e roteiro de avaliação

> Atualização de 29/09/2026: este documento preserva a auditoria editorial de
> 25/09. Autenticação, reportes e limpeza no logout foram implementados depois;
> consulte [BETA-ACESSO.md](BETA-ACESSO.md) para a política vigente e
> [RELATORIO-BETA.md](RELATORIO-BETA.md) para os testes integrados, o canal
> WhatsApp já utilizado e as pendências de publicação. As decisões pendentes
> abaixo retratam a data original, não a situação atual dessas funcionalidades.

| Metadado              | Valor                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Finalidade**        | Fonte de verdade editorial para a landing, capturas, convite e avaliação técnica da beta                                |
| **Estado**            | Aprovado para orientar as issues da landing beta; revisar sempre que o comportamento do produto mudar                   |
| **Issue**             | [#149 — Auditar capacidades reais, alegações e roteiro da beta](https://github.com/Ooliveiradev/QuantIA-MVP/issues/149) |
| **Data da auditoria** | 25 de setembro de 2026                                                                                                  |
| **Base auditada**     | `origin/main` em `9534f48`, com conferência adicional da árvore de trabalho de engenharia disponível em 25/09/2026      |
| **Público imediato**  | Engenheira convidada para a beta e visitantes da futura landing                                                         |

## 1. Como usar este documento

Este documento decide o que pode ser apresentado como capacidade do QuantIA nesta beta. A landing, os materiais de convite, as capturas e o roteiro de avaliação devem usar somente alegações classificadas como **Atual**. Alegações **Experimentais** precisam trazer, no mesmo contexto visual, a condição de uso e a limitação indicada na matriz. Itens **Futuros** não podem aparecer como recursos disponíveis.

Quando documentos divergirem, vale a evidência mais próxima do comportamento executável, nesta ordem:

1. código que integra a jornada visível do usuário;
2. testes automatizados que exercitam essa integração;
3. execução reproduzível do dataset, distinguindo leitura de PDF e composição matemática;
4. documentação técnica atualizada;
5. PRD, roadmap e textos aspiracionais.

Uma frase factual só está liberada quando a matriz abaixo aponta uma evidência e registra sua condição de uso. Mudanças em extração, cálculo, escopo, histórico, exportação, privacidade ou acesso exigem nova revisão deste arquivo.

### Estados editoriais

| Estado               | Significado                                                                                                 | Uso público                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **Atual**            | Existe na jornada integrada e possui evidência em código ou teste.                                          | Pode ser anunciado com as condições e limitações da matriz.   |
| **Experimental**     | Existe, mas depende de qualidade documental, configuração, serviço externo ou validação ainda insuficiente. | Pode ser demonstrado com rótulo explícito e ressalva próxima. |
| **Futuro**           | Está planejado, incompleto ou depende de outra issue.                                                       | Não apresentar como capacidade disponível.                    |
| **Decisão pendente** | Depende de definição do responsável pelo produto.                                                           | Não publicar CTA, identidade ou promessa até a decisão.       |

## 2. Mensagem principal autorizada

### Título

> **Da prancha ao quantitativo que você consegue conferir.**

### Subtítulo

> Envie documentos em PDF, revise os dados identificados, ajuste as premissas de obra e exporte um levantamento com memória de cálculo para apoiar sua conferência técnica.

### Qualificador obrigatório da beta

> **Beta por convite.** Os resultados apoiam o levantamento e precisam ser conferidos pelo profissional responsável antes de qualquer compra, orçamento ou decisão de obra.

O título e o subtítulo descrevem a tarefa profissional. Nomes de modelos, provedores, frameworks, agentes e detalhes de arquitetura ficam fora da mensagem principal. Esses termos podem aparecer em documentação técnica, política de privacidade ou material voltado a desenvolvedores.

### Benefícios permitidos

- **Reduzir a transcrição inicial:** transformar informações identificadas nos documentos em uma tabela revisável.
- **Conferir antes de usar:** editar ambientes e premissas e observar o recálculo do levantamento.
- **Entender a origem dos números:** consultar fórmulas, grandezas, perdas, referências e páginas quando disponíveis.
- **Levar o resultado adiante:** exportar os dados em planilha, CSV ou JSON e usar a impressão do navegador para gerar PDF.

Esses benefícios descrevem recursos do produto. Eles não equivalem a economia de tempo medida, precisão garantida, conformidade normativa integral ou redução comprovada de custos.

### Etapas permitidas para a landing

1. **Defina o que deseja levantar.** Escolha um escopo pronto ou selecione os itens relevantes.
2. **Envie os documentos.** Use uma prancha arquitetônica ou, em caráter experimental, combine arquivos de disciplinas complementares.
3. **Revise o que foi identificado.** Confira ambientes, áreas, acabamentos, alertas e dados ausentes.
4. **Ajuste as premissas.** Corrija os dados necessários e recalcule o quantitativo no navegador.
5. **Consulte e exporte.** Abra a memória de cálculo e gere o formato adequado à sua conferência.

## 3. Matriz de alegações

### 3.1 Entrada, escopo e processamento

| Tema                        | Texto permitido                                                                                                           | Evidência verificável                                                                                                                                                                                                                                                                          | Condição de uso                                                                                                                      | Limitação que deve acompanhar a alegação                                                                                                                                     | Estado           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| PDF arquitetônico único     | “Envie uma prancha arquitetônica em PDF para iniciar o levantamento.”                                                     | [`dropzone.tsx`](../src/components/upload/dropzone.tsx), [`use-file-upload.ts`](../src/hooks/use-file-upload.ts), [`route.ts`](../src/app/api/extract/route.ts) e [`route.test.ts`](../src/app/api/extract/route.test.ts)                                                                      | Arquivo PDF válido, com até 10 MB e assinatura binária `%PDF-`.                                                                      | A leitura depende de informações legíveis e explicitamente presentes no documento. O serviço de extração também precisa estar disponível.                                    | **Atual**        |
| Múltiplos documentos        | “Combine pranchas de arquitetura, estrutura, elétrica e hidrossanitária para uma análise experimental entre disciplinas.” | [`multi-file-dropzone.tsx`](../src/components/upload/multi-file-dropzone.tsx), [`multi-extract.ts`](../src/lib/ia/multi-extract.ts), [`quantificador.ts`](../src/lib/quantificador/quantificador.ts) e [`multi-file-dropzone.test.tsx`](../src/components/upload/multi-file-dropzone.test.tsx) | Enviar ao menos dois arquivos e confirmar a disciplina sugerida para cada um. Cada grandeza precisa constar no documento apropriado. | A interface e o pipeline existem, mas não há linha de base publicada de acurácia por disciplina. Não prometer compatibilização completa nem cobertura de todos os elementos. | **Experimental** |
| Classificação de disciplina | “O sistema sugere a disciplina pelo nome do arquivo e permite corrigi-la antes do processamento.”                         | [`classificador.ts`](../src/lib/ia/disciplinas/classificador.ts) e [`multi-file-dropzone.tsx`](../src/components/upload/multi-file-dropzone.tsx)                                                                                                                                               | O nome do arquivo precisa trazer indícios reconhecíveis; a pessoa confirma pelo seletor.                                             | É uma heurística de nome de arquivo, não uma inspeção técnica conclusiva do conteúdo.                                                                                        | **Atual**        |
| Escopo configurável         | “Escolha os itens que deseja quantificar e salve combinações no navegador.”                                               | [`scope-modal.tsx`](../src/components/upload/scope/scope-modal.tsx), [`presets.ts`](../src/lib/scope/presets.ts), [`storage.ts`](../src/lib/scope/storage.ts) e [`scope-components.test.tsx`](../src/components/upload/scope/scope-components.test.tsx)                                        | Selecionar pelo menos um item. Presets do usuário ficam no navegador atual.                                                          | Selecionar um item não cria dados ausentes. Itens derivados e multidisciplinares dependem das grandezas e documentos descritos na matriz.                                    | **Atual**        |
| Etapas de processamento     | “A interface informa quando está enviando, analisando e calculando.”                                                      | [`upload-stage-indicator.tsx`](../src/components/upload/upload-stage-indicator.tsx) e [`use-file-upload.ts`](../src/hooks/use-file-upload.ts)                                                                                                                                                  | Processamento iniciado pelo upload.                                                                                                  | Os rótulos são estados de interface acionados por temporizadores; não representam percentual ou telemetria real de progresso.                                                | **Atual**        |
| Tratamento de falhas        | “Falhas de formato, conexão, limite, leitura e tempo são apresentadas com mensagem e opção de tentar novamente.”          | [`upload-error.tsx`](../src/components/upload/upload-error.tsx), [`use-file-upload.ts`](../src/hooks/use-file-upload.ts), [`extract.ts`](../src/lib/ia/extract.ts) e [`route.ts`](../src/app/api/extract/route.ts)                                                                             | A falha precisa ser reconhecida pela validação do cliente, pela API ou pelo provedor.                                                | A mensagem orienta a nova tentativa; ela não garante recuperação automática nem preservação do upload anterior.                                                              | **Atual**        |

### 3.2 Leitura, cálculo, revisão e rastreabilidade

| Tema                               | Texto permitido                                                                                                                                    | Evidência verificável                                                                                                                                                                                                                           | Condição de uso                                                                                                                     | Limitação que deve acompanhar a alegação                                                                                                                                                                           | Estado           |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| Identificação de ambientes e áreas | “O QuantIA identifica nomes e áreas que estejam legíveis e escritos na prancha para iniciar a revisão.”                                            | [`prompt.ts`](../src/lib/ia/prompt.ts), [`schema.ts`](../src/lib/ia/schema.ts), [`EXTRAIBILIDADE.md`](./EXTRAIBILIDADE.md) e [`CONFIABILIDADE-E-METRICAS.md`](./CONFIABILIDADE-E-METRICAS.md)                                                   | Nomes e áreas explícitos, PDF legível e escopo da planta compatível com o levantamento esperado.                                    | O desempenho varia por tipologia. A linha de base histórica registrou bons resultados em residências simples e divergências altas em equipamentos públicos complexos. Não publicar uma taxa universal de precisão. | **Experimental** |
| Acabamentos                        | “Acabamentos escritos no documento podem separar os quantitativos por material.”                                                                   | [`acabamento.ts`](../src/lib/calculator/acabamento.ts), [`EXTRAIBILIDADE.md`](./EXTRAIBILIDADE.md) e [`CONFIABILIDADE-E-METRICAS.md`](./CONFIABILIDADE-E-METRICAS.md)                                                                           | O acabamento precisa estar indicado na prancha ou memorial incluído.                                                                | A medição histórica encontrou acabamento em poucos projetos e registrou acerto baixo. Quando ausente, o resultado pode permanecer genérico e precisa de revisão.                                                   | **Experimental** |
| Cálculo determinístico             | “Depois da leitura, fórmulas reproduzíveis calculam quantidades, consumos e perdas a partir dos dados e premissas disponíveis.”                    | [`calculator.ts`](../src/lib/calculator/calculator.ts), [`quantificador.ts`](../src/lib/quantificador/quantificador.ts), [`compositor.ts`](../src/lib/composicoes/compositor.ts) e testes ao lado desses módulos                                | Entradas, escopo e premissas corretos.                                                                                              | O cálculo reproduz fielmente suas entradas; ele não torna correta uma leitura equivocada, uma premissa inadequada ou um dado ausente.                                                                              | **Atual**        |
| Quantidades derivadas              | “Valores derivados são identificados como estimativas paramétricas e exibidos com sua memória de cálculo.”                                         | [`quantificador.ts`](../src/lib/quantificador/quantificador.ts), [`materials-table.tsx`](../src/components/dashboard/materials-table.tsx) e [`presets.ts`](../src/lib/scope/presets.ts)                                                         | Escopo inclui o item e existem as entradas mínimas. O perímetro usa `4 × √área`; o pé-direito padrão é 2,70 m quando não informado. | A aproximação ortogonal não reconstrói a geometria real do ambiente. Rodapés, paredes, pintura e itens associados exigem conferência e podem não servir a plantas irregulares.                                     | **Experimental** |
| Disciplinas complementares         | “Quando os documentos trazem totais ou listas legíveis, o sistema pode levar grandezas estruturais, elétricas e hidrossanitárias ao quantitativo.” | [`multi-extract.ts`](../src/lib/ia/multi-extract.ts), módulos em [`disciplinas/`](../src/lib/ia/disciplinas/), [`quantificador.ts`](../src/lib/quantificador/quantificador.ts) e [`INGESTAO-MULTIDOCUMENTO.md`](./INGESTAO-MULTIDOCUMENTO.md)   | Documentos complementares adequados, grandezas explícitas e classificação correta da disciplina.                                    | Não inferir aço, cabos, eletrodutos ou tubulações a partir de uma planta arquitetônica. Acurácia multidisciplinar ainda não possui benchmark publicável.                                                           | **Experimental** |
| Alertas                            | “Alertas destacam dados ausentes, valores fora de faixa, duplicidades e divergências detectadas pelas regras atuais.”                              | [`auditor.ts`](../src/lib/auditor/auditor.ts), [`auditor-warning.tsx`](../src/components/dashboard/auditor-warning.tsx) e [`auditor.test.ts`](../src/lib/auditor/auditor.test.ts)                                                               | A inconsistência precisa corresponder a uma regra implementada.                                                                     | Os alertas são não bloqueantes e não constituem auditoria completa do projeto, validação legal ou aprovação do responsável técnico. Ausência de alerta não prova correção.                                         | **Atual**        |
| Revisão dos ambientes              | “Edite nomes, áreas e acabamentos, adicione ou remova ambientes e veja o recálculo.”                                                               | [`ambientes-table.tsx`](../src/components/dashboard/ambientes-table.tsx), [`results-dashboard.tsx`](../src/components/dashboard/results-dashboard.tsx) e [`results-dashboard.test.tsx`](../src/components/dashboard/results-dashboard.test.tsx) | Resultado carregado no navegador.                                                                                                   | As alterações valem para a tela e para as exportações daquele resultado; não atualizam o PDF nem criam histórico sincronizado em servidor.                                                                         | **Atual**        |
| Premissas de obra                  | “Ajuste perda, pé-direito e regime de cálculo antes de exportar.”                                                                                  | [`project-parameters-bar.tsx`](../src/components/dashboard/project-parameters-bar.tsx) e [`results-dashboard.tsx`](../src/components/dashboard/results-dashboard.tsx)                                                                           | O profissional escolhe valores adequados ao projeto e ao uso do levantamento.                                                       | Os valores iniciais são premissas gerais ou dados extraídos quando disponíveis. Não apresentá-los como prescrição universal ou homologação normativa.                                                              | **Atual**        |
| Memória de cálculo                 | “Abra cada item para conferir origem, grandeza, perda, quantidade e referência cadastrada.”                                                        | [`materials-table.tsx`](../src/components/dashboard/materials-table.tsx), [`compositor.ts`](../src/lib/composicoes/compositor.ts) e [`materials-table.test.tsx`](../src/components/dashboard/materials-table.test.tsx)                          | O item precisa ter memória estruturada; itens legados exibem memória textual.                                                       | Rastreabilidade significa que a fórmula e a premissa podem ser inspecionadas. Não significa certificação, aderência a toda norma aplicável ou validação da edição vigente para qualquer localidade.                | **Atual**        |

### 3.3 Amostras, histórico, exportação, privacidade e feedback

| Tema                | Texto permitido                                                                     | Evidência verificável                                                                                                                                                                                                                                                                 | Condição de uso                                                                                      | Limitação que deve acompanhar a alegação                                                                                                                                                                                                                                                                                                             | Estado                                  |
| ------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Projetos de amostra | “Explore a interface com uma demonstração de dados fictícios, sem enviar um PDF.”   | [`projects.ts`](../src/lib/samples/projects.ts), [`sample-projects-banner.tsx`](../src/components/upload/sample-projects-banner.tsx), [`use-file-upload.ts`](../src/hooks/use-file-upload.ts) e [`sample-and-history.test.tsx`](../src/components/upload/sample-and-history.test.tsx) | Selecionar uma das duas amostras fornecidas.                                                         | A amostra injeta ambientes e esquadrias pré-definidos diretamente no cálculo. Ela não demonstra nem mede leitura de PDF. Toda captura deve trazer “Demonstração com dados fictícios”.                                                                                                                                                                | **Atual — demonstração sintética**      |
| Histórico recente   | “Reabra até dez levantamentos salvos neste navegador.”                              | [`storage.ts`](../src/lib/history/storage.ts), [`recent-history-list.tsx`](../src/components/upload/recent-history-list.tsx), [`use-file-upload.ts`](../src/hooks/use-file-upload.ts) e [`sample-and-history.test.tsx`](../src/components/upload/sample-and-history.test.tsx)         | Mesmo navegador e armazenamento local disponível; o item não foi removido nem o armazenamento limpo. | Guarda resultado, ambientes e alertas em `localStorage`, não o PDF. Ao reabrir, o dashboard pode recalcular com o escopo ativo e premissas padrão; dados complementares, esquadrias e ajustes da sessão não são todos preservados. Não sincroniza entre dispositivos ou contas e pode ficar acessível a outras pessoas no mesmo perfil do navegador. | **Atual — local**                       |
| Excel               | “Exporte uma planilha com resumo, materiais, memória, ambientes e inconsistências.” | [`excel-exporter.ts`](../src/lib/export/excel-exporter.ts), [`export-modal.tsx`](../src/components/dashboard/export-modal.tsx) e [`export.test.ts`](../src/lib/export/export.test.ts)                                                                                                 | Navegador com suporte a download; abas opcionais conforme configuração.                              | A planilha contém quantitativos, não preços nem orçamento monetário completo. Fórmulas e dados precisam ser conferidos antes do uso profissional.                                                                                                                                                                                                    | **Atual**                               |
| CSV e JSON          | “Exporte os dados em CSV ou JSON para análise e integração própria.”                | [`csv-exporter.ts`](../src/lib/export/csv-exporter.ts), [`export-menu.tsx`](../src/components/dashboard/export-menu.tsx) e [`export-menu.test.tsx`](../src/components/dashboard/export-menu.test.tsx)                                                                                 | Download permitido pelo navegador.                                                                   | Não afirmar integração nativa ou compatibilidade homologada com um ERP específico. A adaptação ao sistema de destino é responsabilidade da integração.                                                                                                                                                                                               | **Atual**                               |
| PDF                 | “Use a impressão do navegador para imprimir ou salvar o relatório em PDF.”          | [`export-menu.tsx`](../src/components/dashboard/export-menu.tsx) e estilos `print` em [`results-dashboard.tsx`](../src/components/dashboard/results-dashboard.tsx)                                                                                                                    | O navegador e o sistema operacional oferecem destino de impressão em PDF.                            | Não existe um gerador dedicado de PDF; paginação e aparência final podem variar conforme navegador, papel e configuração de impressão.                                                                                                                                                                                                               | **Atual — via impressão**               |
| Tratamento do PDF   | “O servidor processa o PDF em memória e não o grava em disco nessa rota.”           | [`route.ts`](../src/app/api/extract/route.ts), [`extract.ts`](../src/lib/ia/extract.ts) e [`SECURITY.md`](./SECURITY.md)                                                                                                                                                              | Uso da rota atual `/api/extract`.                                                                    | O conteúdo é enviado a um serviço externo de leitura. Não usar apenas essa frase para afirmar conformidade integral com a LGPD, descarte verificável pelo provedor ou ausência total de retenção externa.                                                                                                                                            | **Atual, com ressalva de terceiro**     |
| Canal de feedback   | “Use Reportar problema para registrar um relato.”                                   | `src/app/api/reportes/route.ts` e respectivos testes                                                                                                                                                                                                                                  | Conta autorizada e persistência configurada.                                                         | Apenas descrição e contexto técnico, sem anexos de plantas. Falha de gravação retorna erro. Canal oficial e prazo de resposta não definidos.                                                                                                                                                                                                         | **Atual — condicionado à configuração** |
| Acesso beta         | “Beta por convite.”                                                                 | `src/lib/auth/session.ts`, rotas de autenticação e [BETA-ACESSO.md](./BETA-ACESSO.md) — #153/#155                                                                                                                                                                                     | Conta provisionada, allowlist, migração e configuração verificadas no ambiente antes de publicar.    | Código implementado; não equivale a implantação validada. Não oferece cadastro público, recuperação automática nem múltiplos papéis.                                                                                                                                                                                                                 | **Atual — condicionado à ativação**     |

## 4. Alegações proibidas e substituições

| Não publicar                                                     | Motivo                                                                                                             | Substituição segura                                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| “100% de precisão”, “sem erros” ou “sem alucinações”             | A leitura varia por documento e a linha de base histórica registra divergências relevantes.                        | “Resultados revisáveis, com alertas e memória de cálculo.”                                          |
| “Lê qualquer planta”                                             | O fluxo depende de PDF legível, dados explícitos e escopo compatível.                                              | “Lê informações explícitas em pranchas adequadas ao escopo.”                                        |
| “Todas as normas” ou “totalmente conforme SINAPI/TCPO/ABNT”      | O catálogo cobre referências específicas e premissas parametrizadas; não existe auditoria de toda norma aplicável. | “Exibe as referências e premissas cadastradas para conferência.”                                    |
| “Orçamento completo”                                             | O produto entrega quantitativos; não há preços, encargos, BDI, cronograma ou fechamento monetário.                 | “Levantamento quantitativo de materiais.”                                                           |
| “Substitui o engenheiro/orçamentista”                            | Dados ausentes, documentos complexos e premissas exigem julgamento profissional.                                   | “Apoia a leitura, o levantamento e a conferência do profissional.”                                  |
| “Certificado”, “homologado” ou “laudo”                           | Não há certificação ou aprovação de órgão competente.                                                              | “Relatório de apoio com memória de cálculo.”                                                        |
| “Compatível com Sienge, OrçaFascil e qualquer ERP”               | Existem exportações genéricas, sem conector ou homologação específica.                                             | “Exporte CSV ou JSON para integração própria.”                                                      |
| “Seus dados ficam somente no seu computador”                     | O PDF é transmitido ao servidor e ao provedor de leitura; resultados ficam também no navegador.                    | “O PDF não é gravado em disco pela rota atual; consulte como ocorre o processamento por terceiros.” |
| “Auditoria automática garante a correção”                        | O auditor cobre regras enumeradas e os alertas são não bloqueantes.                                                | “Alertas ajudam a localizar pontos que precisam de conferência.”                                    |
| “Quantificação exata de paredes, rodapés ou fachada pela planta” | Parte dessas grandezas usa aproximações paramétricas.                                                              | “Estimativas derivadas identificadas e abertas à revisão.”                                          |

## 5. Divergências documentais encontradas

Estas divergências não devem ser resolvidas escolhendo a frase mais otimista. A comunicação pública segue a matriz deste documento até que código, teste e medição sustentem uma revisão.

| Fonte                                                                                           | Divergência                                                                                                                                                                              | Decisão editorial                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`README.md`](../README.md)                                                                     | Usa “extração confiável sem alucinações”, “acurácia comprovada” e linguagem ampla de automação.                                                                                          | Não reutilizar essas expressões. Explicar condições de leitura e revisão humana.                                                                                       |
| [`README.md`](../README.md)                                                                     | Chama CSV/JSON de interoperabilidade com ERPs específicos, sem conector ou teste de homologação.                                                                                         | Anunciar formatos genéricos; não citar integração nativa.                                                                                                              |
| [`README.md`](../README.md) e [`PRD.md`](./PRD.md)                                              | Misturam recursos atuais, fases planejadas e uma matriz de acesso que não corresponde à aplicação anônima atual.                                                                         | Classificar autenticação, RBAC, histórico de servidor e isolamento multiusuário como futuros.                                                                          |
| [`PRD.md`](./PRD.md), [`ROADMAP.md`](./ROADMAP.md) e [`EXTRAIBILIDADE.md`](./EXTRAIBILIDADE.md) | A Fase 1 exclui valores derivados, enquanto o escopo padrão atual inclui rodapé, paredes, pintura e alvenaria derivados.                                                                 | Descrever derivados como experimentais, com fórmula e limitação geométrica explícitas.                                                                                 |
| [`COBERTURA-MATERIAIS.md`](./COBERTURA-MATERIAIS.md)                                            | Afirma “100% de rastreabilidade, auditabilidade e fidelidade” e mistura “Disponível hoje”, fases futuras e complementares.                                                               | Usar a matriz deste documento; cobertura de código não equivale a fidelidade medida.                                                                                   |
| [`CONFIABILIDADE-E-METRICAS.md`](./CONFIABILIDADE-E-METRICAS.md)                                | Combina resultados excelentes em residências simples, erro agregado alto em projetos complexos e 0% no eixo matemático.                                                                  | Nunca transformar o 0% de composição em taxa de precisão da leitura ou do produto completo.                                                                            |
| [`dataset/README.md`](../dataset/README.md) e [`EPIC-69-STATUS.md`](./EPIC-69-STATUS.md)        | O primeiro ainda mostra checklist não concluído; o segundo registra baseline histórica completa. Na árvore compartilhada, os PDFs privados não estão disponíveis para repetir a leitura. | Tratar números de leitura como medição histórica contextualizada. Reexecutar com os 10 PDFs e a versão atual antes de publicar qualquer número.                        |
| [`INGESTAO-MULTIDOCUMENTO.md`](./INGESTAO-MULTIDOCUMENTO.md)                                    | Declara fluxo canônico e disciplinas suportadas, mas não apresenta benchmark de acurácia por disciplina.                                                                                 | Apresentar multi-documento como experimental.                                                                                                                          |
| Interface atual                                                                                 | A exportação usa “Exportar quantitativos” (#171). Outros trechos usam “Padrão SINAPI”, “Auditoria & Conformidade” e “processado com sucesso” em contextos que podem sugerir validação mais ampla.                                             | Na landing, preferir “levantamento quantitativo”, “referências cadastradas”, “alertas” e “processamento concluído”. Revisar a microcopy da interface em issue própria. |

### 5.1 Regra para métricas públicas

| Métrica disponível                                       | O que ela mede                                                                                                                                                                     | Uso permitido                                                                                                                                            |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linha de base histórica de 10 projetos                   | Leitura de ambientes, áreas e acabamentos em uma versão e conjunto específicos. Registrou resultados muito diferentes entre residências simples e equipamentos públicos complexos. | Evidência interna para definir limites. Não transformar em uma taxa geral nem publicar sem reexecutar os 10 PDFs privados na versão que irá para a beta. |
| Erro de composição de 0,0% em oito orçamentos analíticos | Coincidência entre os três índices cadastrados e os índices profissionais preenchidos nesses gabaritos.                                                                            | Pode sustentar que fórmulas e índices são reproduzíveis nesse recorte. Não chamar de precisão da leitura, do quantitativo inteiro ou da obra.            |
| Sondas históricas de latência                            | Tempo observado em chamadas de modelos e condições específicas.                                                                                                                    | Não publicar promessa de segundos ou ganho de tempo sem medição do fluxo completo no ambiente da beta.                                                   |
| Quantidade de testes automatizados                       | Cobertura de cenários codificados.                                                                                                                                                 | Evidência de comportamento, desde que a suíte relevante esteja aprovada. Não usar como taxa de acerto em documentos reais.                               |

## 6. Jornada real do produto

| Etapa              | O que a pessoa faz                                                                     | O que o produto faz hoje                                                                     | Ponto de revisão ou limite                                                                      |
| ------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1. Entrada         | Acessa `/`.                                                                            | Mostra diretamente o upload, sem landing e sem login.                                        | A separação entre landing pública e aplicativo depende das issues #153 e #155.                  |
| 2. Escopo          | Mantém um modelo pronto ou personaliza os itens.                                       | Salva a escolha e presets próprios em `localStorage`.                                        | Itens derivados ou multidisciplinares continuam condicionados às entradas disponíveis.          |
| 3A. PDF único      | Envia uma prancha arquitetônica de até 10 MB.                                          | Valida arquivo, envia à rota de extração, calcula e audita.                                  | Conferir se nomes, áreas e acabamentos estão escritos e legíveis.                               |
| 3B. Múltiplos PDFs | Adiciona ao menos dois arquivos, confere disciplinas e data de referência.             | Processa os documentos, reconcilia dados e leva grandezas disponíveis ao cálculo.            | Fluxo experimental; a classificação sugerida deve ser conferida.                                |
| 3C. Amostra        | Escolhe residência ou apartamento de demonstração.                                     | Carrega dados sintéticos pré-definidos diretamente no cálculo.                               | Não houve leitura de PDF; a tela e qualquer captura devem declarar isso.                        |
| 4. Processamento   | Aguarda os estados visuais.                                                            | Exibe “enviando”, “analisando” e “calculando”; responde com resultado ou erro.               | Os estágios não medem progresso real.                                                           |
| 5. Alertas         | Lê os apontamentos.                                                                    | Mostra inconsistências encontradas pelas regras implementadas.                               | Alertas não bloqueiam uso e não cobrem todos os erros possíveis.                                |
| 6. Revisão         | Confere ambientes, páginas, áreas, acabamentos e confiança; corrige quando necessário. | Recalcula os materiais no navegador após a edição.                                           | A revisão humana é etapa obrigatória da beta.                                                   |
| 7. Premissas       | Confere perda, pé-direito e regime.                                                    | Recalcula sem nova leitura do documento.                                                     | Valores padrão podem não servir ao projeto.                                                     |
| 8. Memória         | Expande um material.                                                                   | Mostra origem, classe do dado, grandeza, perda, quantidade e referência quando estruturadas. | “Lido” e “derivado” têm garantias diferentes.                                                   |
| 9. Exportação      | Escolhe Excel, CSV, JSON ou impressão.                                                 | Gera arquivos no navegador ou abre a impressão.                                              | Conferir conteúdo e apresentação antes de compartilhar ou comprar.                              |
| 10. Histórico      | Volta ao início e reabre um resultado recente.                                         | Mantém até dez resultados no navegador.                                                      | Sem conta, sincronização ou recuperação entre dispositivos. Limpar em computador compartilhado. |
| 11. Feedback       | Abre “Reportar problema”.                                                              | Coleta categoria, descrição e contexto; pode aceitar PDF com consentimento.                  | Persistência depende da configuração; canal e prazo da beta precisam ser definidos.             |

## 7. Microcopy da beta

### Convite

> Você foi convidada para avaliar a beta do QuantIA, uma ferramenta de apoio ao levantamento quantitativo a partir de pranchas em PDF. Durante o teste, queremos observar onde o fluxo reduz trabalho de transcrição, onde os dados exigem correção e se a memória de cálculo ajuda na conferência. Esta versão é de avaliação e os resultados não devem ser usados sem revisão técnica.

### Antes do envio

> Para obter um resultado útil, envie uma prancha legível com nomes e áreas dos ambientes escritos no desenho ou no quadro de áreas. Acabamentos, pé-direito, esquadrias e grandezas de outras disciplinas só podem ser considerados quando constarem nos documentos enviados.

### Amostra

> **Demonstração com dados fictícios.** Esta amostra abre o fluxo de revisão e cálculo sem processar um PDF e não mede a capacidade de leitura do sistema.

### Revisão humana

> Confira ambientes, áreas, acabamentos, premissas, alertas e itens derivados antes de exportar. A ausência de alerta não confirma que o projeto está correto.

### Valores derivados

> **Estimativa derivada.** Este valor foi calculado a partir de uma aproximação geométrica ou premissa informada. Confira se o método representa o projeto antes de usar a quantidade.

### Histórico local

> Os resultados recentes ficam salvos neste navegador, em até dez itens. O PDF não é guardado nesse histórico. Em computador compartilhado, limpe os itens ao terminar.

### Tratamento do PDF

> O PDF é processado em memória e enviado ao serviço de leitura usado pelo QuantIA. A rota atual não grava o arquivo em disco. Consulte os termos e a política aplicáveis antes de enviar documentos confidenciais.

### Feedback

> Encontrou uma leitura incorreta, cálculo inesperado ou dificuldade na interface? Use **Reportar problema**, descreva o que esperava e o que aconteceu. Anexe a prancha somente se tiver autorização e consentir com o envio.

### Exportação

> Revise o levantamento antes de exportar. Os arquivos contêm quantitativos e premissas; não substituem orçamento de custos, laudo, projeto ou responsabilidade técnica.

## 8. Objeções e respostas permitidas

| Objeção                                  | Resposta autorizada                                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| “Posso confiar sem conferir?”            | Não. A beta organiza a leitura, o cálculo e os alertas para facilitar a conferência, mas a aprovação continua com o profissional responsável.                                  |
| “Funciona com qualquer PDF?”             | O resultado depende da legibilidade e do que está escrito. Pranchas com quadro de áreas e documentos adequados ao escopo oferecem melhores condições de leitura.               |
| “Ele mede pela escala?”                  | A leitura arquitetônica não deve inventar áreas pela escala. Alguns itens do escopo atual usam aproximações derivadas claramente identificadas e precisam de conferência.      |
| “Entrega orçamento pronto?”              | Entrega quantitativos e memória de cálculo. Preços, encargos, BDI, produtividade, cronograma e fechamento comercial não fazem parte desta beta.                                |
| “Está conforme todas as normas?”         | O sistema mostra referências e premissas cadastradas para itens específicos. Cabe ao profissional conferir vigência, localidade, especificação e regras aplicáveis ao projeto. |
| “Meus arquivos ficam salvos?”            | A rota atual não grava o PDF em disco, mas o envia ao serviço externo de leitura. Os resultados recentes ficam no armazenamento local do navegador.                            |
| “Integra com meu ERP?”                   | É possível exportar CSV e JSON para uma integração própria. Não há conector homologado com ERP específico nesta versão.                                                        |
| “Funciona para estrutura e instalações?” | Existe um fluxo experimental para documentos complementares quando as grandezas estão explícitas. Ele ainda não possui uma taxa de acurácia publicável por disciplina.         |

## 9. Roteiro autônomo de avaliação — 10 a 15 minutos

### Preparação

A avaliadora precisa de:

- acesso autorizado à beta;
- um navegador em desktop;
- um PDF de planta baixa que ela possa enviar, com autorização de uso, até 10 MB e preferencialmente com nomes e áreas explícitos;
- permissão para baixar uma planilha localmente;
- este roteiro aberto para registrar **Sucesso**, **Erro** ou **Dúvida** em cada tarefa.

Se não houver um PDF autorizado, execute as tarefas 1 a 6 com a amostra e marque a tarefa 7 como **Não executada**. Não use a amostra para avaliar leitura de documento.

### Escala de registro

| Resultado         | Quando marcar                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------- |
| **Sucesso**       | A tarefa foi concluída sem ajuda e o resultado esperado ficou claro.                      |
| **Erro**          | A ação falhou, produziu dado incorreto ou impediu a continuação.                          |
| **Dúvida**        | A tarefa terminou, mas o significado, próximo passo ou confiabilidade não ficaram claros. |
| **Não executada** | Faltou documento autorizado, acesso ou recurso necessário.                                |

### Tarefas

| Tempo       | Tarefa observável                                                                            | Resultado esperado                                                                                             | O que registrar                                                                             |
| ----------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 0:00–1:00   | Leia a apresentação inicial e diga, em uma frase, o que espera receber.                      | A expectativa menciona levantamento revisável, e não orçamento completo ou substituição profissional.          | Frase da avaliadora e qualquer termo que induziu outra expectativa.                         |
| 1:00–2:00   | Abra **Personalizar escopo**, examine os modelos e escolha **Apenas Revestimento Cerâmico**. | O indicador mostra o nome do escopo e três itens.                                                              | Sucesso/Erro/Dúvida; o que “escopo” significou para você.                                   |
| 2:00–3:00   | Abra uma amostra.                                                                            | O dashboard aparece sem upload e identifica claramente a demonstração como fictícia.                           | Sucesso/Erro/Dúvida; se ficou claro que nenhum PDF foi lido.                                |
| 3:00–5:00   | Confira o total de ambientes; altere a área de um deles; observe o quantitativo.             | A área e os materiais são recalculados sem novo processamento.                                                 | Valor antes/depois e se a relação entre edição e recálculo ficou compreensível.             |
| 5:00–6:30   | Abra **Ajustar premissas**, altere uma premissa e depois restaure os padrões.                | O resultado reage à mudança e volta ao estado padrão.                                                          | Qual premissa foi alterada; se o efeito e a restauração ficaram claros.                     |
| 6:30–8:00   | Expanda um material e localize origem, grandeza, perda, quantidade e referência.             | A memória permite explicar de onde veio o número; a classe “lido” ou “derivado” fica visível quando aplicável. | Explique o número com suas palavras; anote o campo que faltou ou confundiu.                 |
| 8:00–9:30   | Exporte a planilha Excel e abra o arquivo.                                                   | O download contém resumo, materiais, memória, ambientes e inconsistências conforme a configuração.             | Sucesso/Erro/Dúvida; dados ausentes, excessivos ou difíceis de localizar.                   |
| 9:30–12:30  | Volte, escolha **Enviar outro arquivo** e envie o PDF real autorizado.                       | O arquivo é validado; a interface passa pelos estados e abre resultado ou erro orientativo.                    | Tempo percebido; Sucesso/Erro/Dúvida; mensagem recebida se falhar.                          |
| 12:30–14:00 | Compare três ambientes e suas áreas com a prancha.                                           | A pessoa consegue identificar acertos, ausências e divergências e corrigir a tabela.                           | Para cada um: correto, incorreto ou ausente; valor esperado e obtido.                       |
| 14:00–15:00 | Abra **Reportar problema** e descreva uma divergência ou sugestão sem anexar o PDF.          | O formulário permite categorizar e enviar o relato.                                                            | Sucesso/Erro/Dúvida; ID ou mensagem de retorno; não anexar documento nesta avaliação curta. |

### Extensão opcional: múltiplas disciplinas

Execute esta extensão somente se houver ao menos dois PDFs autorizados e tempo adicional. Selecione **Multi-Documento**, adicione os arquivos, confirme manualmente cada disciplina e processe. Registre se a classificação sugerida estava correta, quais grandezas apareceram e quais dados esperados ficaram ausentes. Trate todo resultado como experimental.

### Perguntas finais de feedback

1. Em qual etapa você precisou parar para interpretar o que o produto queria dizer?
2. Qual número você conferiu primeiro e por quê?
3. A diferença entre dado lido, valor derivado e premissa ficou clara? Dê um exemplo.
4. Algum texto sugeriu precisão, conformidade ou abrangência maior do que o resultado demonstrou?
5. O que faltou para você decidir se um quantitativo estava pronto para exportação?
6. A planilha ajuda seu processo atual? O que você removeria ou acrescentaria?
7. Você usaria o histórico local neste formato? Há risco no seu computador de trabalho?
8. Qual seria o próximo projeto que você testaria e quais documentos ele exigiria?
9. Qual foi o erro ou dúvida mais grave da sessão?
10. De 0 a 10, quão útil seria repetir o teste com outro projeto? O que precisa mudar para aumentar a nota em dois pontos?

### Registro mínimo por ocorrência

Para cada erro ou dúvida, registrar:

- tarefa e horário aproximado;
- nome do arquivo anonimizado ou tipo de amostra;
- ação realizada;
- resultado esperado;
- resultado observado;
- ambiente, área, material ou exportação afetada;
- captura sem dados pessoais, se necessária;
- severidade percebida: bloqueia, atrasa ou apenas confunde;
- autorização e consentimento separados antes de anexar qualquer prancha.

## 10. Decisões que cabem ao responsável

| Decisão                             | Por que é necessária                                                                                                                               | Bloqueia                                              |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **CTA externo**                     | Definir se haverá “Solicitar acesso”, “Falar com a equipe” ou apenas “Entrar”. Um botão sem destino e política de resposta não deve ser publicado. | Landing e convite público.                            |
| **Canal oficial de contato**        | Escolher e-mail, formulário persistido ou outro canal; definir responsável e prazo de resposta.                                                    | Microcopy final de feedback e suporte.                |
| **Identidade da conta beta**        | Informar a conta convidada e a allowlist mantida no servidor, sem inserir identificadores privados no repositório.                                 | Autenticação da issue #153 e envio do acesso.         |
| **Domínio e ambiente**              | Definir URL pública, ambiente de produção ou homologação e política de dados aplicável.                                                            | Links, política, capturas finais e publicação.        |
| **Política do histórico no logout** | Decidir se resultados e presets locais serão removidos ao sair em computador compartilhado.                                                        | Texto final de privacidade e implementação do logout. |
| **Política de reportes**            | Decidir se exige sessão, se aceita anexo e onde os relatos são persistidos e acompanhados.                                                         | Canal de feedback confiável na beta.                  |

## 11. Checklist editorial antes de publicar

- [ ] Toda frase factual da landing aparece na matriz como **Atual** ou **Experimental**.
- [ ] Toda alegação experimental mostra condição e limitação no mesmo bloco visual.
- [ ] Nenhuma frase promete precisão universal, cobertura normativa integral, orçamento completo, certificação ou substituição do profissional.
- [ ] Amostras e capturas sintéticas exibem “Demonstração com dados fictícios”.
- [ ] Métricas de leitura foram reexecutadas com os PDFs privados e a versão atual antes de publicar qualquer número.
- [ ] Métricas matemáticas são identificadas como eixo de composição e não como precisão do produto completo.
- [ ] O texto explica que o PDF é enviado a um serviço externo e que o histórico de resultados fica no navegador.
- [ ] A necessidade de revisão humana aparece antes do upload, no resultado e antes da exportação.
- [ ] “Salvar PDF” é descrito como impressão do navegador.
- [ ] CSV e JSON não são anunciados como integração homologada com ERP.
- [ ] CTA, contato, conta beta, domínio e política de reportes foram decididos e testados.
- [ ] Uma pessoa sem explicação oral conseguiu executar o roteiro e registrar Sucesso, Erro ou Dúvida em cada tarefa.

## 12. Evidência de verificação desta auditoria

Na data desta auditoria:

- `npm run validar:dataset -- --sem-ia` concluiu e mediu somente o eixo de composição. Como esperado, reportou **0 projetos com extração medida**; os PDFs privados não estão versionados e nenhuma métrica de leitura atual pode ser inferida dessa execução.
- Na base limpa de `origin/main`, os 43 arquivos de teste e os 361 testes passaram. A cobertura também passou as travas do projeto: 86,03% de statements, 76,41% de branches, 82,48% de functions e 87,20% de lines.
- Lint, React Doctor, build de produção e auditoria de segredos do bundle foram aprovados. Esses gates comprovam a integridade da entrega, não a acurácia da leitura de documentos reais.
- O documento não altera algoritmos, dataset ou interface. Ele registra o comportamento observado e as restrições editoriais para as issues subsequentes.
