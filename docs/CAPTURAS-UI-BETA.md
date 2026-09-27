# Capturas da interface da beta

Assets reproduzíveis da interface implementada, gerados com a amostra sintética
`casa-unifamiliar-120m2` definida em `src/lib/samples/projects.ts`. Nenhuma
prancha real, resposta de extração, credencial ou dado de cliente participa da
captura. O aviso visível de demonstração permanece nos estados de resultado.

## Arquivos

| Arquivo                                               |    Viewport | Conteúdo                                      | Texto alternativo                                                                                         | Legenda ao exibir                 |
| ----------------------------------------------------- | ----------: | --------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `public/capturas/beta-entrada-desktop.webp`           | 1440 × 1000 | Entrada e seleção de escopo                   | Espaço de trabalho QuantIA para iniciar levantamento, escolher escopo e abrir um projeto de demonstração. | Demonstração com dados fictícios. |
| `public/capturas/beta-materiais-memoria-desktop.webp` | 1440 × 1000 | Quantitativo de materiais e memória expandida | Quantitativo de materiais da residência sintética, com a memória de cálculo de porcelanato aberta.        | Demonstração com dados fictícios. |
| `public/capturas/beta-revisao-mobile.webp`            |   390 × 844 | Resumo de revisão no celular                  | Revisão mobile do levantamento sintético, identificada como demonstração com dados fictícios.             | Demonstração com dados fictícios. |

As imagens estão em WebP (qualidade 92), no tamanho do viewport de captura e
sem ampliação de pixels. O script oculta apenas o indicador de desenvolvimento
do Next.js; nenhum conteúdo da aplicação é removido ou alterado. A issue #155 ainda criará a landing; os textos
alternativos e legendas acima devem acompanhar cada imagem quando ela for
incorporada à página pública.

## Reprodução

1. Instale as dependências do repositório e inicie o app (`npm run dev`).
2. Execute `CAPTURAS_BASE_URL=http://127.0.0.1:3000 npx tsx scripts/capturar-capturas-beta.ts` (no PowerShell, defina `$env:CAPTURAS_BASE_URL` antes do comando).
3. O script abre `/app`, valida o título e o rótulo da amostra, carrega a
   residência fictícia para resultados, expande a memória de porcelanato e
   exporta os três arquivos em `public/capturas/`.

Capturas revisadas visualmente em 27/09/2026 no Chromium do Playwright,
viewports desktop (1440 × 1000) e celular (390 × 844). Valores, nomes de
ambientes e materiais são os da fixture acima; a rota usa a própria aplicação,
sem chave de IA e sem upload de PDF.

## Captura após a proteção da beta (#153)

O script agora autentica pela rota real antes de abrir o workspace. Para reproduzir
sem dados ou credenciais reais, use o provedor sintético de `e2e/support/auth-server.mjs`
em uma instância local isolada:

1. Inicie `node e2e/support/auth-server.mjs` (porta 3101).
2. Inicie o Next na porta 3100 com `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3101`,
   chave pública `e2e-public-placeholder`, `BETA_ALLOWED_USER_ID=11111111-1111-4111-8111-111111111111`
   e `APP_ORIGIN=http://localhost:3100`. Esses valores servem apenas à simulação local.
3. Execute o script com `CAPTURAS_BASE_URL=http://localhost:3100`,
   `CAPTURAS_EMAIL=beta@example.test` e `CAPTURAS_PASSWORD=synthetic-password`.
4. Confira novamente os enquadramentos antes de substituir os assets.

Não existe exceção de autenticação na aplicação. O provedor sintético é exclusivo
dos testes; nunca configure esse provedor ou essas identidades em produção.
Os assets desta entrega mantêm as capturas aprovadas na #154; o aviso de saída
e limpeza de dados acrescentado pela #153 fica fora das telas capturadas antigas.
