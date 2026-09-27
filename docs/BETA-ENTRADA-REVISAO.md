# Entrada e revisão técnica da beta

Implementação das issues #151 e #152, sobre os componentes e tokens aprovados na #150.

## Rotas e entrada

- `/app` é o espaço de trabalho. `/` redireciona temporariamente para `/app` até a entrega da landing (#155). A proteção de acesso permanece na #153.
- O escopo salvo é carregado após a hidratação para evitar divergência entre o HTML do servidor e o navegador. O contrato de `useFileUpload` permanece inalterado.
- PDF único inicia a análise na seleção. Múltiplos PDFs exigem ao menos dois arquivos, confirmação da disciplina e envio explícito. Rejeições de formato, tamanho e nomes duplicados são anunciadas; o servidor continua validando o conteúdo binário.
- Limites existentes: 10 MB por arquivo e 10,5 MB por requisição completa, incluindo multipart. Nenhum limite de processamento foi ampliado.
- A seleção múltipla e suas disciplinas permanecem disponíveis durante uma falha e após o retorno para nova tentativa. O escopo fica visível e indisponível para alteração enquanto há processamento.
- Amostras são identificadas como demonstrações fictícias na entrada, no resultado, na impressão e no histórico. Abrir uma amostra não envia PDF.

## Revisão e exportação

- O resumo reúne área dos ambientes, contagem de ambientes, materiais e pontos de atenção. A área não é rotulada como leitura direta após edição.
- Alertas mostram localização, motivo e orientação. As ações levam à seção de ambientes, materiais ou premissas; medições pendentes abrem os campos correspondentes.
- Acabamentos, nomes e áreas continuam editáveis. Alterações recalculam os resultados usados pela tela, memória, CSV, Excel, JSON e impressão.
- A origem da base é exibida a partir dos metadados estruturados. Origem ou confiança ausente não é promovida a leitura direta ou confiança alta. Composições são identificadas como parametrizadas.
- A quantidade-base em outra unidade não é usada como substituto da quantidade de projeto. Quantidades de projeto e compra permanecem distintas.
- A memória usa botões nativos acessíveis por teclado, mantém fontes e vigências disponíveis e identifica metadados ausentes.
- Filtros de tela não omitem ambientes ou materiais do relatório impresso. A impressão usa texto completo no lugar dos campos editáveis e preserva números em português.

## Limitações preservadas

O histórico atual armazena um resultado e seus ambientes, mas não o PDF, as esquadrias nem todas as premissas e o escopo original. Ao reabrir, os valores salvos são preservados até uma edição. O aviso de histórico explicita a necessidade de conferir os dados antes de editar e reutilizar. A persistência integral do contexto não foi adicionada nesta entrega.

Nenhuma fórmula, composição, modelo de extração ou afirmação de conformidade normativa foi alterada. Os testes E2E usam PDFs fictícios e respostas interceptadas; eles verificam a jornada e a consistência, não a precisão de leitura do provedor.

## Verificação

- Componentes: rejeição de arquivos, duplicidade de nomes, revisão de medições, origem desconhecida, edição de acabamento/área/perda, divergências entre disciplinas e reabertura do histórico.
- Integração: comparação entre tabela, memória e JSON exportado após edição.
- Playwright: upload válido/inválido, erro de leitura, múltiplos documentos com retry, amostra, exportação, teclado, persistência de escopo e redirecionamento.
- Viewports de 390 e 1440 px; capturas geradas em `test-results/` e inspeção de impressão com tabelas completas mesmo após filtro.
- Portas de qualidade: testes, cobertura, lint, React Doctor, build de produção e auditoria de segredos do bundle.
