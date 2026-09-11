# Política de Segurança e Divulgação Responsável

A equipe do **QuantIA** valoriza a segurança de seus usuários, dados e infraestrutura. Esta política descreve as diretrizes para relatar vulnerabilidades de segurança de maneira ética e responsável, bem como nosso compromisso com a comunidade de segurança.

---

## 🛡️ Versões Suportadas

Recebem correções e atualizações contínuas de segurança:

| Versão / Branch | Suportada | Notas                                         |
| --------------- | --------- | --------------------------------------------- |
| `main`          | ✅ Sim    | Versão mais recente em produção e homologação |
| `< 0.1.0`       | ❌ Não    | Versões legadas/descontinuadas                |

---

## 🔒 Como Reportar uma Vulnerabilidade

Se você identificou uma vulnerabilidade de segurança no QuantIA, pedimos que relate de forma confidencial e responsável **antes** de qualquer divulgação pública:

1. **GitHub Security Advisory (Preferencial)**:
   - Abra um aviso de segurança privado acessando a aba [Security / Advisories](https://github.com/Ooliveiradev/QuantIA-MVP/security/advisories) do repositório no GitHub.
   - Clique em **"Report a vulnerability"** para abrir um canal direto e encriptado com os mantenedores.

2. **E-mail de Segurança**:
   - Caso não possua conta no GitHub ou prefira contato direto, envie um e-mail para `daniloribeiro.dev@gmail.com` com o assunto `[SECURITY] Vulnerabilidade no QuantIA`.

### O que incluir no seu relatório:

- Descrição detalhada da vulnerabilidade encontrada (ex.: tipo de falha, endpoints ou componentes afetados).
- Instruções passo a passo reproduzíveis ou prova de conceito (PoC) segura (scripts, payloads ou requisições HTTP curl).
- Análise de impacto potencial e recomendações de mitigação ou correção, se houver.
- Informações sobre o ambiente testado (SO, navegador, versão).

---

## ⏱️ Nossos Prazos e Compromissos (SLAs)

Nos comprometemos a tratar todos os reportes com seriedade, celeridade e transparência:

- **Confirmação inicial de recebimento**: Até **48 horas úteis**.
- **Triagem e avaliação de gravidade (CVSS)**: Até **5 dias úteis**.
- **Plano de remediação e correção (Hotfix)**:
  - Severidade Crítica / Alta: Até **7 dias corridos**.
  - Severidade Média / Baixa: Próximo ciclo de release regular.
- **Divulgação pública coordenada**: Uma vez liberada a correção, forneceremos o devido crédito ao pesquisador (se solicitado) no GitHub Security Advisory e nas notas de lançamento.

---

## 🧭 Diretrizes de Safe Harbor (Porto Seguro)

Consideramos suas atividades autorizadas e **não tomaremos medidas legais** contra pesquisadores que ajam de boa-fé e sigam as seguintes regras:

1. **Não degradar o serviço**: Não realizar testes de negação de serviço (DoS/DDoS) volumétricos ou ataques de força bruta destrutivos.
2. **Não acessar nem exfiltrar dados de terceiros**: Caso consiga acesso a dados ou credenciais durante o teste, interrompa a extração imediatamente e relate o fato sem persistir ou compartilhar as informações.
3. **Não realizar engenharia social**: Ficam expressamente proibidos ataques de phishing ou coerção contra colaboradores ou usuários.
4. **Privacidade e Confidencialidade**: Conceda um tempo razoável para a correção antes de discutir ou publicar detalhes da vulnerabilidade com terceiros.

---

## 🔍 Defesas Automáticas Ativas no Repositório

Para manter o ecossistema protegido contra regressões e ameaças conhecidas, mantemos ativas as seguintes ferramentas:

- **Varredura de Segredos**: Gitleaks em todo o histórico e working directory em push/PR.
- **Auditoria de Código Estático (SAST)**: GitHub CodeQL para JavaScript e TypeScript com varredura semanal e em pull requests.
- **Monitoramento de Dependências**: Dependabot integrado para pacotes npm e GitHub Actions.
- **Trava de Vulnerabilidades**: Pipeline de CI rejeitando deploys que contenham dependências com vulnerabilidades de severidade `high` ou `critical`.
- **Inspeção de Magic Number**: Validação estrita de cabeçalhos binários (`%PDF-`) em upload de arquivos.

Para obter detalhes arquiteturais sobre as defesas implementadas, consulte [`docs/SECURITY.md`](docs/SECURITY.md).
