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
do Next.js; nenhum conteúdo da aplicação é removido ou alterado. A landing da
issue #155 já incorpora esses assets com textos alternativos e legendas.
As capturas adicionais da revisão integrada de 29/09/2026 estão vinculadas no
[relatório da beta](RELATORIO-BETA.md), sem substituir estes assets públicos.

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

O script agora entra pela interface real antes de abrir o workspace. Para uma
reprodução sem dados ou credenciais reais, use o emulador Auth do Firebase:

1. Inicie `npx -y firebase-tools@15.32.0 emulators:start --only auth --project quantia-d533b`.
2. Inicie o Next na porta 3100 com `NEXT_PUBLIC_FIREBASE_API_KEY=e2e-public-placeholder`,
   `NEXT_PUBLIC_FIREBASE_APP_ID=1:949042029362:web:e2e-placeholder`,
   `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`,
   `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`,
   `FIREBASE_BETA_ALLOWED_UID=beta-e2e-user` e `APP_ORIGIN=http://localhost:3100`.
   Não use esses valores em produção.
3. Crie a conta sintética verificada executando o `globalSetup` dos testes E2E
   ou usando o painel local do emulador. Execute o script com
   `CAPTURAS_BASE_URL=http://localhost:3100`,
   `CAPTURAS_EMAIL=beta@example.test` e `CAPTURAS_PASSWORD=synthetic-password`.
4. Confira novamente os enquadramentos antes de substituir os assets.

Não existe exceção de autenticação na aplicação. O emulador é exclusivo dos
testes; nunca configure seu endereço ou suas identidades em produção.
Na issue #171, a captura móvel foi regenerada no emulador com a mesma amostra
sintética para mostrar “Exportar quantitativos”. As duas capturas desktop foram
revisadas e não contêm o botão antigo, permanecendo como aprovadas na #154.
