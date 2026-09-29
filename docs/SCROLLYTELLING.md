# Experimento de scrollytelling da landing

## Proposta implementada

A seção “Como funciona” conta uma história em três capítulos: informação explícita na prancha, conferência profissional e cálculo determinístico. Um diagrama acompanha a leitura no desktop, passando de planta a dados revisáveis e memória de cálculo. As capturas reais do produto continuam logo depois da história. O exemplo ilustrativo usa dados fictícios: 20 m² e perda de 10%, resultando em 22 m².

A mudança fica isolada neste PR experimental. Não altera extração, fórmulas, autenticação ou fluxos privados.

## Estrutura

- `scroll-story.tsx`: conteúdo renderizado no servidor, capítulos semânticos e diagrama decorativo fora da árvore de acessibilidade.
- `story.module.css`: desenho, composição responsiva e estágio sticky, habilitado somente após a inicialização do runtime.
- `landing-motion.tsx`: preferência de movimento observada durante a sessão e importação dinâmica protegida contra respostas obsoletas após alternância ou desmontagem.
- `scroll-runtime.ts`: uma timeline GSAP/ScrollTrigger, um Lenis e um callback no ticker. A animação acompanha o avanço e o retorno da rolagem.

GSAP controla transformações e opacidade; CSS faz a composição e o sticky. Lenis suaviza apenas o wheel em telas a partir de 1000 × 700 com ponteiro preciso. Touch e telas menores mantêm rolagem nativa e texto compacto. Three.js e Framer Motion não foram adicionados: a história não exige cena 3D nem outro motor de animação.

## Movimento e acessibilidade

A decisão anterior de manter movimento independentemente do sistema foi substituída na issue #170. Com `prefers-reduced-motion: reduce`, a landing mantém a narrativa estática e rolagem nativa, sem instanciar Lenis ou timeline. A preferência inicial e suas mudanças durante a sessão são respeitadas; voltar a `no-preference` restaura o efeito somente em desktop compatível. Não há controle adicional de movimento.

O conteúdo essencial nunca depende da animação. A página permanece legível sem JavaScript ou se o módulo dinâmico falhar. O link “Ir direto ao produto”, âncoras nativas, ordem de foco e navegação por teclado permanecem disponíveis. O desenho é complementar e não contém controles focáveis. A versão impressa apresenta os capítulos sem o diagrama.

## Desempenho e ciclo de vida

- GSAP, ScrollTrigger e Lenis ficam em um módulo dinâmico exclusivo da landing; não são necessários para renderizar seu HTML.
- Com preferência inicial reduzida, o módulo dinâmico não é solicitado. Em telas pequenas, ele pode ser baixado, mas a timeline e o Lenis não são instanciados.
- Sem canvas/WebGL, vídeos, novas imagens grandes ou atualizações de estado React por frame.
- O callback de Lenis é retirado do ticker quando a aba fica oculta. Não há segundo loop de requestAnimationFrame.
- MatchMedia reverte estilos e timeline ao sair do breakpoint ou ativar movimento reduzido. Ao sair da rota, listeners, ticker e instância de rolagem são descartados.
- Lenis é parado antes de ser destruído para impedir que seu timeout de rolagem nativa restaure a classe HTML após a navegação.

O orçamento estrutural é uma timeline, uma instância de rolagem e animações de transform/opacity, apenas quando o movimento é permitido.

## Verificação

Os testes de componente cobrem preferência inicial reduzida, alternância, desmontagem, falha do runtime e importação pendente cancelada. Os testes Playwright cobrem avanço e retorno entre capítulos, remoção dos estilos da timeline e da classe Lenis ao reduzir movimento, reativação, âncoras, teclado, resize e saída de rota. A versão estática é verificada em desktop (1440 px) e celular (390 px), além da cobertura responsiva da landing e da leitura sem JavaScript.

Na revisão visual, percorra “Como funciona” nos dois sentidos com movimento permitido e compare com a preferência reduzida em desktop e celular. A narrativa deve permanecer legível, sem estágio sticky ou suavização de rolagem no modo reduzido. O desenho é ilustrativo, não uma captura do aplicativo.

## Referências

- [GSAP ScrollTrigger](https://www.gsap.com/docs/v3/Plugins/ScrollTrigger/)
- [GSAP matchMedia](<https://www.gsap.com/docs/v3/GSAP/gsap.matchMedia()/>)
- [Lenis e integração com GSAP](https://github.com/darkroomengineering/lenis)
