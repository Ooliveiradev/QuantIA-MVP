# Diretrizes e Hábitos do Agente (QuantIA-MVP)

Este arquivo define os padrões operacionais obrigatórios para qualquer agente que atue no repositório **QuantIA-MVP**.

---

## 🎯 Premissas Fundamentais do Projeto

1. **A IA apenas lê; quem calcula é o código determinístico**:
   - O Agente Extrator (`src/lib/ia/`) extrai apenas dados textuais/visuais explicitamente escritos na prancha.
   - O Motor de Cálculo (`src/lib/calculator/`) calcula quantidades, perdas e consumos de forma 100% matemática e auditável.
   - Nunca estime valores a partir de escala visual sem que haja uma classe formal de dado derivada.
2. **Privacidade e Repositório Limpo**:
   - Nenhum PDF arquitetônico deve ser versionado no Git (`dataset/**/*.pdf` permanece no `.gitignore`).
   - Nenhum segredo (como `GEMINI_API_KEY` ou chaves de banco) deve chegar ao código ou aos bundles públicos.
3. **Padrão de Excelência e Barra de Qualidade**:
   - Sempre optar pela melhor barra de qualidade de referência possível em qualquer tarefa, gauntlet loop, correção de CI ou refatoração, sem atalhos ou concessões.

---

## 🩺 Hábito Obrigatório Pré-Merge (Checklist de Qualidade)

**Antes de realizar qualquer merge para a branch `main`, abrir ou fechar Pull Requests, o agente DEVE executar e aprovar rigorosamente os 5 passos abaixo:**

1. **Testes Unitários**:
   ```bash
   npm test
   ```
   *Critério*: 100% dos testes devem passar sem erros (Vitest).

2. **Linter**:
   ```bash
   npm run lint
   ```
   *Critério*: Zero erros ou avisos de formatação e tipagem pelo ESLint.

3. **React Doctor (Diagnóstico de Saúde React)**:
   ```bash
   npm run doctor
   ```
   *Critério*: Diagnosticar e resolver problemas de performance, segurança, acessibilidade e bugs em componentes React antes de qualquer merge.

4. **Build de Produção**:
   ```bash
   npm run build
   ```
   *Critério*: Compilação estrita do Next.js sem falhas de tipagem TypeScript (`tsc`).

5. **Auditoria de Segredos no Bundle**:
   ```bash
   npm run security:bundle
   ```
   *Critério*: Garantir que nenhuma credencial de servidor foi vazada para arquivos compilados do cliente.

---

## 📁 Convenções do Projeto

- Siga a organização documentada em `docs/CONVENTIONS.md`.
- Para o dataset e validação, utilize o comando `npm run validar:dataset` (`scripts/validar-dataset.ts`).
- Ícones devem usar exclusivamente `Material Symbols` através do componente `<Icon name="..." />`.
