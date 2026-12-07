# Valore — Equipe de 7 Especialistas (`valore-team`)

Plugin oficial do workspace **Valore — Gestão Financeira** para orquestração de desenvolvimento, garantia de qualidade (QA) e release multiplataforma (Windows Electron + Android Capacitor).

## Agentes Inclusos

1. **`@architect`** (`agents/architect.md`) — Arquiteto & Product Lead
2. **`@ux-ui`** (`agents/ux-ui.md`) — Designer de UX/UI & Usabilidade (Desktop & Mobile)
3. **`@frontend`** (`agents/frontend.md`) — Engenheiro Front-end
4. **`@backend`** (`agents/backend.md`) — Engenheiro Back-end & Dados
5. **`@code-review`** (`agents/code-review.md`) — Revisor de Código & Manutenibilidade
6. **`@qa-debug`** (`agents/qa-debug.md`) — QA, Testes & Debugging
7. **`@devops`** (`agents/devops.md`) — DevOps, Build & Release

## Skills Inclusas

- `orquestrando-equipe-valore`: Define os 3 fluxos oficiais entre os 7 agentes, as 5 Regras de Ouro e o formato enxuto de entrega.
- `auditando-qualidade-valore`: Runbook operacional do `@qa-debug` em 7 dimensões, integrado ao comando `npm run test:qa`.

## Comandos Rápidos de Qualidade

```bash
npm run test:verify   # Integridade de sintaxe, paridade de versão, IDs e parsers
npm run test:qa       # Suíte completa de QA (Core contábil + Runtime Electron Desktop & Mobile + Paridade)
npm run test:e2e      # Diagnóstico E2E completo de navegação
```
