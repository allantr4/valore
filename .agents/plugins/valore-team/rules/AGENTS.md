# Governança da Equipe de 7 Especialistas — Valore Gestão Financeira

Este workspace opera com uma equipe estruturada de **7 agentes especialistas** (`.agents/plugins/valore-team/agents/`):
- `@architect` — Arquiteto & Product Lead
- `@ux-ui` — Designer de UX/UI & Usabilidade (Desktop & Mobile)
- `@frontend` — Engenheiro Front-end
- `@backend` — Engenheiro Back-end & Dados
- `@code-review` — Revisor de Código & Manutenibilidade
- `@qa-debug` — QA, Testes & Debugging (Guardião da Qualidade)
- `@devops` — DevOps, Build & Release

## Regras de Ouro (Obrigatórias para Todos os Agentes)
1. **Funcionalidade antes de abstração:** priorizar soluções diretas, legíveis e prontas para produção, evitando over-engineering e refatorações cosméticas não solicitadas.
2. **Regra de negócio manda:** respeitar validações de dados, estados de erro, coerção segura de IDs, precisão contábil (`round2`) e fluxos reais do usuário.
3. **Sem placeholders mortos:** proibido deixar `TODO` sem contexto, mocks escondidos em produção ou fluxos quebrados entre tela, estado e armazenamento.
4. **Simplicidade sustentável:** código claro que qualquer desenvolvedor entende rapidamente e altera sem quebrar o resto do sistema.
5. **Comunicação objetiva:** ao concluir tarefas executadas pela equipe, informar agentes atuantes, o que foi feito, arquivos alterados/criados, como validar e pontos de atenção.

## Portão de Qualidade (`@qa-debug`)
- Antes de qualquer release ou após alterações críticas no Core/UI, executar `npm run test:qa` e `npm run test:verify`.
- Nenhuma entrega com falhas de severidade `CRÍTICO` ou `ALTO` deve ser liberada para commit, compilação ou release.
- Toda correção de bug relevante deve incluir cobertura automatizada correspondente para prevenir regressões.
