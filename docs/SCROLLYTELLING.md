# Experimento de scrollytelling da landing

## Proposta implementada

A seção “Como funciona” conta uma história em três capítulos: informação explícita na prancha, conferência profissional e cálculo determinístico. Um diagrama acompanha a leitura no desktop, passando de planta a dados revisáveis e memória de cálculo. As capturas reais do produto continuam logo depois da história. O exemplo ilustrativo usa dados fictícios: 20 m² e perda de 10%, resultando em 22 m².

A mudança fica isolada neste PR experimental. Não altera extração, fórmulas, autenticação ou fluxos privados.

## Estrutura

- `scroll-story.tsx`: conteúdo renderizado no servidor, capítulos semânticos e diagrama decorativo fora da árvore de acessibilidade.
- `story.module.css`: desenho, composição responsiva e estágio sticky, habilitado somente após a inicialização do runtime.
- `landing-motion.tsx`: inicialização automática e importação dinâmica com proteção contra desmontagem durante o carregamento.
- `scroll-runtime.ts`: uma timeline GSAP/ScrollTrigger, um Lenis e um callback no ticker. A animação acompanha o avanço e o retorno da rolagem.

GSAP controla transformações e opacidade; CSS faz a composição e o sticky. Lenis suaviza apenas o wheel em telas a partir de 1000 × 700 com ponteiro preciso. Touch e telas menores mantêm rolagem nativa e texto compacto. Three.js e Framer Motion não foram adicionados: a história não exige cena 3D nem outro motor de animação.

## Movimento e acessibilidade

Por decisão de produto neste experimento, o movimento fica sempre habilitado, sem botão e independente de `prefers-reduced-motion`. Essa exceção é limitada à landing; as demais telas continuam respeitando a preferência do sistema. Os limites responsivos abaixo preservam o uso em telas pequenas.

O conteúdo essencial nunca depende da animação. A página permanece legível sem JavaScript ou se o módulo dinâmico falhar. O link “Ir direto ao produto”, âncoras nativas, ordem de foco e navegação por teclado permanecem disponíveis. O desenho é complementar e não contém controles focáveis. A versão impressa apresenta os capítulos sem o diagrama.

## Desempenho e ciclo de vida

- GSAP, ScrollTrigger e Lenis ficam em um módulo dinâmico exclusivo da landing; não são necessários para renderizar seu HTML.
- Em telas pequenas, o módulo pode ser baixado, mas a timeline e o Lenis não são instanciados.
- Sem canvas/WebGL, vídeos, novas imagens grandes ou atualizações de estado React por frame.
- O callback de Lenis é retirado do ticker quando a aba fica oculta. Não há segundo loop de requestAnimationFrame.
- MatchMedia reverte estilos e timeline ao sair do breakpoint. Ao sair da rota, listeners, ticker e instância de rolagem são descartados.
- Lenis é parado antes de ser destruído para impedir que seu timeout de rolagem nativa restaure a classe HTML após a navegação.

O orçamento estrutural é uma timeline, uma instância de rolagem e animações de transform/opacity. No build local de produção, o módulo separado de animação mede 133.575 bytes, ou 49.435 bytes gzip (48,3 KiB). O smoke test de produção confirmou movimento ativo com a preferência reduzida do sistema e nenhum erro de runtime. Não se presume 60 fps em todos os dispositivos: a avaliação visual em hardware real continua parte da revisão deste experimento.

## Verificação

Os testes de componente cobrem o estado inicial, movimento ativo com preferência reduzida, ausência de controles de movimento e desmontagem. Os testes Playwright cobrem ida e volta entre capítulos, wheel, movimento ativo mesmo com preferência reduzida, âncoras, resize, saída para login, ausência de JavaScript e larguras de 320/390/540/768/1024/1440/2560 pixels com espaço reservado para a barra de rolagem.

Para a revisão visual, abra a landing, percorra “Como funciona” nos dois sentidos e confirme que não há botão de movimento. Compare com a versão estática em uma tela pequena. O desenho ilustrativo não deve ser interpretado como uma captura do aplicativo. O fundo do topo usa a largura disponível do contêiner e padding interno; evita `100vw`, que inclui a barra de rolagem e causava overflow horizontal em navegadores com barra clássica.

## Referências

- [GSAP ScrollTrigger](https://www.gsap.com/docs/v3/Plugins/ScrollTrigger/)
- [GSAP matchMedia](<https://www.gsap.com/docs/v3/GSAP/gsap.matchMedia()/>)
- [Lenis e integração com GSAP](https://github.com/darkroomengineering/lenis)
