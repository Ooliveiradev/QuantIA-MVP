# Landing pública — issue #155

A rota `/` apresenta o QuantIA em português com narrativa orientada à conferência,
três etapas, capturas reais da issue #154, limitações, privacidade e entrada por
convite. Nenhum upload, sessão, histórico ou reporte é montado pelo layout público.

A composição combina Blueprint Dark no hero com superfícies claras, marca
compartilhada, números e rótulos técnicos. Todas as imagens têm dimensões,
texto alternativo, legenda de dados fictícios e link para a captura integral.
A imagem principal usa preload; as demais usam carregamento adiado e tamanhos
responsivos. Não há captura privada, depoimento, métrica inventada nem imagem
social sem aprovação. Metadados sociais são textuais; domínio/canonical ficam
para a definição do ambiente real.

## Movimento

A direção solicitada para esta entrega permite movimento de apresentação:
entrada do hero em sequência, revelação única das seções e feedback de ações.
As transições usam apenas opacidade e deslocamentos pequenos, easing suave,
sem animação contínua ou parallax. Não há biblioteca de motion adicional.

`LandingMotion` é a única ilha client da landing. O conteúdo permanece renderizado
e legível no servidor; o observer só anima seções ao entrar na tela. Movimento
reduzido desativa animações e cancela as que estiverem em curso. Sem JavaScript,
o hero também mantém estado estático; âncoras, links e capturas continuam operantes.

## Revisão e integrações

Testes cobrem navegação, teclado/skip link, hierarquia, ausência de componentes
privados, imagens, movimento reduzido, JavaScript desativado e ausência de
overflow em 320, 390, 768 e 1440 px. A revisão visual usa capturas integrais
geradas pelo Playwright em `test-results/`.

As fontes oficiais Geist são servidas localmente pelo pacote `geist`, mantendo
as variáveis e tipografia compartilhadas, sem download de Google Fonts no build.

O login e a autorização da issue #153 integram esta entrega. Consulte
[BETA-ACESSO.md](./BETA-ACESSO.md) para ativação da conta e migrações. Não há
publicação ou provisionamento automático nesta alteração.
