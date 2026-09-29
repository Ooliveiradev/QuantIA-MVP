# Relatório de validação integrada da beta

**Issue:** [#156](https://github.com/Ooliveiradev/QuantIA-MVP/issues/156).
**Data:** 29/09/2026. **Base local:** `85e9fa7816d683919bea1cf730e006a6506f3185`.
**Conclusão:** verificação local aprovada com ressalvas documentadas; decisão de publicação ampliada e encerramento da epic ainda pendentes. Este relatório não declara homologação nem precisão estatística.

## Situação da avaliação externa

O responsável informou que já enviou pelo **WhatsApp** o link do site, acesso por sua conta autorizada e perguntas para a engenheira. Não foi enviado novo convite nesta auditoria. Identidade, senha, mensagens privadas e PDFs não integram este pacote.

O retorno da engenheira ainda não foi apresentado nesta conversa. Portanto, a conclusão do roteiro sem intervenção, as divergências encontradas em documentos reais e a decisão final do responsável permanecem **não verificadas**. O roteiro e o formulário abaixo complementam as perguntas já enviadas.

As dependências #149–#155 estavam fechadas na consulta ao GitHub. A #156 e a epic #148 permanecem abertas até as pendências abaixo serem resolvidas ou avaliadas pelo responsável.

## Evidência dos gates

Execução local em Windows, Node.js 24.16.0, Chromium e emuladores oficiais Firebase Auth/Firestore. As alterações desta entrega são documentação e capturas; nenhuma integração TypeSafe, dependência ou cálculo foi alterado. A skill solicitada foi aplicada à separação entre julgamentos semânticos e verificações determinísticas: esta auditoria usa código e evidência observável.

| Comando                                           | Resultado observado                                                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                                        | 57 arquivos, **498 testes aprovados**, 8,03 s                                                                                                 |
| `npm run lint`                                    | Exit 0, sem erros ou avisos                                                                                                                   |
| `npm run doctor`                                  | Exit 0; **1 aviso**, `react-doctor/artifact-baas-authority-surface`; análise abaixo                                                           |
| `npm run build`                                   | Exit 0; TypeScript aprovado e 12 páginas geradas; `/app` e APIs dinâmicas                                                                     |
| `npm run security:bundle`                         | Exit 0; **26 arquivos** públicos verificados, nenhum segredo de servidor encontrado                                                           |
| `npm run test:coverage`                           | 498 testes aprovados; statements **85,68%**, branches **77,49%**, functions **80,52%**, lines **86,75%**; todos acima dos limites 80/75/80/80 |
| `npm run test:e2e -- --workers=2 --reporter=line` | **29 testes aprovados**, 1,1 min, sem retries                                                                                                 |
| `git ls-files '*.pdf'`                            | Nenhum PDF rastreado na árvore atual; isto não é uma auditoria de todo o histórico Git                                                        |

Vitest precisou executar fora do sandbox para iniciar subprocessos. A primeira tentativa E2E falhou ao abrir a configuração pessoal do Firebase (`EPERM`); a execução aprovada usou configuração temporária isolada:

```powershell
$env:XDG_CONFIG_HOME = Join-Path $env:TEMP 'quantia-156-firebase'
npm run test:e2e -- --workers=2 --reporter=line
```

Os E2E emitiram avisos de `NO_COLOR`/`FORCE_COLOR`, consulta de metadados do Google e carregamento de imagens LCP. Não houve falha de teste. O aviso LCP merece medição de performance antes de qualquer promessa de velocidade; não foi tratado como evidência de falha funcional.

### Triagem do React Doctor

O aviso identifica configuração Firebase no chunk público `.next/static/chunks/18y0wkzxg5jvu.js`. Em `src/lib/firebase/client.ts`, os campos são a configuração pública do SDK Web; as credenciais Admin ficam em módulo `server-only`. `src/lib/auth/session.ts` verifica cookie com revogação, e-mail verificado e UID autorizado no servidor. `firestore.rules` nega leituras e escritas diretas do cliente.

**Classificação:** configuração pública esperada, sem exposição de autoridade comprovada na revisão local. A auditoria de bundle passou. O aviso continua visível, sem supressão. As regras efetivamente implantadas e o IAM remoto não foram inspecionados; o resultado local não comprova a configuração remota do Firestore.

## Jornadas e alcance dos testes

| Jornada                        | Evidência executada                                                                                                                         | Limite                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Visitante → landing → login    | `e2e/landing.spec.ts`; navegação por âncora, imagens, CTA, ausência de chamadas privadas                                                    | Também consultado anonimamente no domínio público                                                          |
| Conta válida → app             | `e2e/auth.spec.ts`; login Firebase emulado, cookie HttpOnly/SameSite, destino fixo `/app`                                                   | Sem usar conta real da engenheira                                                                          |
| Amostra → revisão → exportação | `e2e/beta-review.spec.ts`, `sample-and-export.spec.ts`; 390 e 1440 px, perda alterada para 12%, JSON baixado e comparado ao valor na tabela | Menus Excel/CSV/PDF exercitados; abertura da planilha no software da engenheira continua no roteiro humano |
| Logout e outra aba             | `e2e/auth.spec.ts`; remoção do cookie, histórico e presets, comunicação entre abas                                                          | Não apaga arquivos já baixados                                                                             |
| Arquivo inválido               | `e2e/error-scenarios.spec.ts`; TXT recusado antes da API; erro 422 de PDF ilegível e tentativa novamente                                    | Extração Gemini interceptada; não mede leitura de PDF real                                                 |
| Expiração/perda de sessão      | Remoção de cookies, evento de foco e redirecionamento `reason=expired`; testes unitários de validação da sessão                             | Não foi aguardada a duração real de oito horas                                                             |
| API direta sem sessão          | POST `/api/extract` e `/api/reportes` recusados com 401, local e produção pública                                                           | Não depende de ocultar botões                                                                              |
| Conta fora da allowlist        | Login recusado; ID token usado como cookie é recusado; teste unitário cobre cookie validado com UID divergente/403                          | Identidades sintéticas no emulador                                                                         |
| Reporte                        | `e2e/reportes.spec.ts`; gravação autenticada no Firestore emulado                                                                           | Persistência remota não verificada                                                                         |
| Limites e origem               | `src/lib/auth/auth.test.ts` e testes das rotas: rate limit, origem, corpo limitado e falha fechada                                          | Não foi provocada saturação no ambiente real                                                               |

## Revisão editorial e privacidade

Conferidos `docs/COMUNICACAO-BETA.md`, `landing-page.tsx`, `product-figure.tsx` e o resultado renderizado:

- Título e subtítulo correspondem à mensagem autorizada; a landing apresenta conferência profissional, beta por convite, ausência de preços e limitações documentais.
- As três figuras trazem **“Demonstração com dados fictícios”**, descrição alternativa e ampliação. Os estados de resultado também explicam que nenhum PDF foi analisado para gerar a amostra.
- Disciplinas complementares e valores derivados aparecem como experimentais. Não há promessa numérica de acurácia na landing.
- A landing informa envio do PDF a serviço externo e histórico local sem sincronização. Logout/expiração removem projetos e escopos; arquivos exportados permanecem sob controle da pessoa.
- **Pendência editorial:** o botão do dashboard ainda se chama “Exportar Orçamento”, embora entregue quantitativos sem preços. O roteiro abaixo esclarece o significado; o rótulo deve ser alinhado antes de ampliar a divulgação.
- A seção histórica da comunicação de 25/09 não deve ser usada como estado atual de autenticação. A política implementada está em [BETA-ACESSO.md](BETA-ACESSO.md).

## Revisão visual e acessibilidade

Capturas produzidas nesta execução, exclusivamente com dados sintéticos:

| Estado              | Desktop                                            | Celular                                          |
| ------------------- | -------------------------------------------------- | ------------------------------------------------ |
| Landing             | [1440 px](evidencias/beta-156/landing-1440.png)    | [390 px](evidencias/beta-156/landing-390.png)    |
| Entrada             | [1440 px](evidencias/beta-156/entrada-1440.png)    | [390 px](evidencias/beta-156/entrada-390.png)    |
| Revisão e materiais | [1440 px](evidencias/beta-156/resultados-1440.png) | [390 px](evidencias/beta-156/resultados-390.png) |

Landing e resultados foram inspecionados visualmente em desktop/celular: hierarquia, legendas e alertas legíveis; tabelas largas usam rolagem interna no celular. Os E2E verificam ausência de overflow da página em 320, 390, 540, 768, 1024, 1440 e 2560 px na landing. Menus de exportação, mensagens de erro e foco foram verificados por asserções de navegador, não por captura de cada estado.

O salto “Ir para o conteúdo” recebe Tab e transfere foco ao `main`. A memória abre com Enter e fecha com Espaço. A seleção de escopo por teclado persiste após recarregar em celular. Conteúdo e navegação pública continuam disponíveis sem JavaScript.

Contraste calculado deterministicamente pela luminância relativa sRGB dos tokens opacos do CSS: texto `#172638` sobre `#f4f7fa` **14,25:1**; secundário `#526477` sobre `#f4f7fa` **5,66:1**; alerta `#855400` sobre `#fff3d8` **5,84:1**; texto escuro da landing `#b8c5d4` sobre `#0b1120` **10,74:1**. Estes pares superam 4,5:1; isso não certifica todos os estados, transparências, imagens, modos ou leitores de tela.

**Ressalva de movimento:** os testes confirmam que a landing continua animada com `prefers-reduced-motion: reduce`. É uma decisão explícita em [SCROLLYTELLING.md](SCROLLYTELLING.md), implementada com `respectReducedMotion: false`. Não foi revertida silenciosamente nesta auditoria. A revisão deve decidir uma alternativa estática para essa preferência antes de declarar a experiência plenamente acessível.

## Preview, produção e configuração

URLs obtidas da API de deployments do GitHub, sem mudar configurações:

| Ambiente                                  | Endereço e base                                                                                   | Resultado em 29/09/2026                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preview                                   | [Deployment 6735905584](https://quant-mre25d4za-ooliveiradevs-projects.vercel.app), SHA `85e9fa7` | `/`, `/login`, `/app` e APIs retornam 302 para SSO da Vercel. A landing **não está pública neste preview**; o bloqueio impede testar ali a autorização da aplicação |
| Deployment de produção                    | [Deployment 6735988880](https://quant-lp82je1w7-ooliveiradevs-projects.vercel.app), SHA `3d02ed0` | URL específica também protegida pelo SSO da Vercel                                                                                                                  |
| Domínio público registrado no repositório | [QuantIA](https://quant-ia.vercel.app)                                                            | `/` 200; `/login` 200; `/app` 307 para `/login`; GET `/api/auth/session` 401; POST `/api/extract` e `/api/reportes` 401                                             |

O domínio público foi obtido do campo `homepage` do repositório; o endereço exato enviado pelo WhatsApp não foi confirmado. O deployment de produção tem SHA diferente da base local; os resultados locais não são apresentados como testes autenticados dessa implantação.

No domínio público, HTTP redireciona com **308 para HTTPS**. HTTPS responde com HSTS de 63072000 segundos, `includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` e política de referência. **CSP está em Report-Only**, não em enforcement.

Checklist para o responsável, sem copiar valores secretos:

- [ ] Confirmar o endereço enviado à engenheira e a implantação/commit escolhidos para avaliação.
- [ ] Preparar preview compartilhável com landing pública e repetir 401/403 nas APIs e login autorizado; a proteção global da Vercel não comprova o controle de acesso do app.
- [ ] Conferir `APP_ORIGIN` igual à origem HTTPS; Firebase Web correto e Node >= 22.
- [ ] Conferir credencial Admin exclusivamente no servidor, `GEMINI_API_KEY` e `FIREBASE_BETA_ALLOWED_UID`; confirmar e-mail verificado da conta autorizada.
- [ ] Garantir ausência de `FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST` e `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST` remotos.
- [ ] Conferir regras remotas Firestore negando acesso direto e reporte autenticado persistido.
- [ ] Conferir limites na borda para múltiplas instâncias; os contadores do código vivem em cada processo (login 10/15 min, operação por identidade 10/10 min).
- [ ] Avaliar CSP em Report-Only e promover enforcement após verificar que os fluxos legítimos continuam funcionando.
- [ ] Executar login, logout e revogação no ambiente escolhido; verificar cookie `__Host-quantia-session`, Secure, HttpOnly e SameSite=Lax.

Não foram lidos valores de segredos, alterada a allowlist ou removida a proteção de nenhum deployment. As verificações remotas autenticadas exigem participação do responsável; não precisam que ele envie a senha ao agente.

## Roteiro autônomo para a engenheira

Use o link e o acesso recebidos pelo WhatsApp. Se abrir uma tela de login **da Vercel**, avise o responsável: essa tela não é o login QuantIA. Se não conseguir entrar no QuantIA, registre a mensagem, sem enviar senha ou token.

Reserve cerca de 15 minutos. Não precisa enviar PDF para testar a amostra. Para cada tarefa, marque **Concluí / Tive dúvida / Não consegui / Não executei**. Tente primeiro sem ajuda; registre qualquer intervenção necessária.

1. Leia a apresentação e escreva o que espera receber. Entre pelo botão **Entrar**.
2. Em **Personalizar escopo**, examine os itens e aplique **Apenas Revestimento Cerâmico**. Confirme o nome no indicador.
3. Abra **Residência Unifamiliar (120m²)**. Identifique o aviso de demonstração fictícia.
4. Em **Visão Completa**, altere a área de um ambiente, anote antes/depois e observe o recálculo. Restaure o valor depois.
5. Abra **Ajustar premissas**, altere a margem de perda, compare o resultado e use **Restaurar padrões**.
6. Abra a memória de um material. Localize origem, quantidade de projeto, perda e quantidade de compra. Explique com suas palavras o que é lido, derivado ou parametrizado.
7. Abra **Exportar Orçamento** → **Planilha Excel**. O nome do botão ainda é esse, mas o arquivo é um levantamento de quantidades, sem preços. Abra a planilha, confira um ambiente e um material contra a tela. O JSON, CSV e a impressão do navegador são alternativas.
8. Opcional: em **Enviar outro arquivo**, envie um PDF que você tenha autorização para processar por serviço externo. Compare três ambientes e áreas com a prancha e registre dados corretos, incorretos ou ausentes. Não compartilhe a prancha ou capturas com identificação pelo formulário de feedback.
9. Abra **Reportar problema** para uma divergência; registre a confirmação ou eventual erro. O formulário não aceita anexos PDF nesta beta. Você também pode responder pelo WhatsApp já usado com o responsável.
10. Exporte o que deseja guardar e clique **Sair e limpar dados locais**. Confirme o retorno ao login e que `/app` pede nova entrada. O histórico e escopos locais são apagados; os arquivos baixados não são apagados.

## Modelo de feedback pelo WhatsApp

Copie apenas se ajudar a complementar as perguntas já recebidas:

```text
Data e navegador/dispositivo:
Tarefas 1–10: Concluí / Tive dúvida / Não consegui / Não executei
Em quais tarefas precisei de ajuda:
Maior dificuldade e ação que tentei:
Esperava ver:
O que apareceu (mensagem exata, sem dados privados):
Dado incorreto/ausente: campo, valor esperado e valor mostrado:
Os alertas explicaram o que revisar? Exemplo:
Entendi a diferença entre lido, derivado e parametrizado? Exemplo:
Confiança nas quantidades: baixa / média / alta; o que conferi para decidir:
Consegui abrir e conferir a planilha? O que faltou:
Prioridade: bloqueia o uso / atrasa / apenas confunde
Uma correção que eu priorizaria:
```

O responsável deve transformar os relatos em ocorrências anonimizadas com tarefa, esperado/observado, severidade e critério de reprodução. Não publicar credenciais, nomes de clientes, endereços, PDFs ou trechos de conversa sem autorização. Uma avaliação individual serve para encontrar problemas, não para demonstrar acurácia estatística.

## Texto para aprovação e pendências de encerramento

Texto proposto, ainda não enviado por esta auditoria:

> O QuantIA está em beta por convite. A ferramenta ajuda a transformar informações dos documentos em um levantamento revisável, com memória de cálculo e exportação. Comece pela amostra fictícia e registre suas dúvidas pelo WhatsApp. A leitura pode conter erros ou ausências; confira os dados antes de qualquer compra, orçamento ou decisão de obra. O PDF é enviado a serviço externo e os resultados locais são apagados ao sair ou expirar a sessão. Quantitativos não incluem preços; derivações e múltiplas disciplinas são experimentais.

| Pendência                                                                           | Evidência necessária para concluir                                                                         |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [Preview público — #169](https://github.com/Ooliveiradev/QuantIA-MVP/issues/169)    | Landing 200 sem SSO da Vercel; app/API protegidos; URL e SHA registrados                                   |
| [Movimento reduzido — #170](https://github.com/Ooliveiradev/QuantIA-MVP/issues/170) | Decisão de produto e alternativa/teste que respeite a preferência do sistema                               |
| [Copy de exportação — #171](https://github.com/Ooliveiradev/QuantIA-MVP/issues/171) | Rótulo alinhado a levantamento/quantitativos, sem sugerir orçamento de custos                              |
| Configuração remota                                                                 | Checklist acima conferido no ambiente escolhido, incluindo regras Firestore e limites na borda             |
| Avaliação humana                                                                    | Respostas da engenheira, tarefas concluídas sem ajuda e divergências priorizadas                           |
| Decisão final                                                                       | Responsável registra aprovação ou correções necessárias antes de ampliar publicação/acesso e encerrar #148 |

Nenhum novo envio à engenheira, publicação ou ampliação de acesso faz parte da execução desta auditoria. O compartilhamento inicial já ocorreu por decisão do responsável, conforme informado acima.
