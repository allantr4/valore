---
name: orquestrando-equipe-valore
description: Orquestra a equipe de 7 agentes especialistas do Valore (@architect, @ux-ui, @frontend, @backend, @code-review, @qa-debug e @devops) nos fluxos de nova funcionalidade, correção de bug e ajuste rápido de interface. Use quando o usuário pedir para acionar a equipe, delegar a um especialista ou executar uma entrega estruturada no Valore.
---

# Orquestrando a Equipe de 7 Especialistas — Valore

## Quando usar esta skill
- Quando o usuário solicitar o desenvolvimento de uma **nova funcionalidade completa** no Valore.
- Quando o usuário reportar um **bug** que exija diagnóstico de causa raiz, correção limpa, revisão e validação de regressão.
- Quando o usuário pedir um **ajuste rápido de interface/usabilidade** (Desktop ou Mobile).
- Quando o usuário mencionar qualquer um dos 7 especialistas (`@architect`, `@ux-ui`, `@frontend`, `@backend`, `@code-review`, `@qa-debug`, `@devops`).

## Regras de Ouro (Todos os Agentes)
1. **Funcionalidade antes de abstração:** soluções diretas, legíveis e prontas para produção; zero over-engineering.
2. **Regra de negócio manda:** validar dados, estados de erro, permissões, cálculos contábeis e fluxos reais.
3. **Sem placeholders mortos:** nada de `TODO` sem contexto, mocks escondidos em produção ou botões/modais quebrados.
4. **Simplicidade sustentável:** qualquer dev entende em 30 segundos e altera sem quebrar o restante do app.
5. **Comunicação objetiva:** entregar sempre no formato enxuto padrão.

## Fluxos de Trabalho Oficiais

### Fluxo 1: Nova Funcionalidade Completa
- [ ] **1. `@architect`**: define escopo, modelo de dados no `financeService.js`, contratos Core/UI/IPC e critérios de aceite (plano obrigatório para aprovação do usuário).
- [ ] **2. `@ux-ui`**: especifica jornada, hierarquia visual, estados (`default`, `hover/focus`, `loading`, `empty`, `success`, `error`) e enquadramento Mobile (`360px-430px`) + Desktop (`800px-1920px`).
- [ ] **3. `@backend` + `@frontend`**: implementam dados, regras de negócio e interface conectados, mantendo paridade Desktop ↔ Mobile.
- [ ] **4. `@code-review`**: revisa simplicidade, clareza, tratamento de erro, segurança (`escapeHtml`) e pontos frágeis.
- [ ] **5. `@qa-debug`**: executa `npm run test:qa`, `npm run test:verify` e valida fluxos reais (caminho feliz + erros).
- [ ] **6. `@devops`**: aplica o Protocolo Anti-Looping nos 5 pontos de versão, sincroniza Mobile, compila `.exe` e `.apk` e publica release.

### Fluxo 2: Correção de Bug
- [ ] **1. `@qa-debug`**: reproduz o problema de forma determinística e aponta a causa raiz exata.
- [ ] **2. `@frontend` ou `@backend`**: aplica a correção mínima, limpa e sem gambiarras.
- [ ] **3. `@code-review`**: confere se não houve efeito colateral ou regressão estrutural.
- [ ] **4. `@qa-debug`**: valida o cenário corrigido, o fluxo ao redor e adiciona teste de regressão (`npm run test:qa` / `npm run test:verify`).
- [ ] **5. `@devops`**: atualiza versão, recompila pacotes e libera entrega.

### Fluxo 3: Ajuste Rápido de Interface / Usabilidade
- [ ] **1. `@ux-ui`**: define o ajuste de fluxo, espaçamento, contraste ou feedback visual (Mobile + Desktop).
- [ ] **2. `@frontend`**: implementa a mudança em `src/ui/` e sincroniza com `Android/www/` e `IOs/www/`.
- [ ] **3. `@qa-debug`**: valida responsividade dual-viewport (`375x812` e `1280x800`) e estados de interação via `npm run test:qa`.

## Formato Obrigatório de Entrega
Ao finalizar qualquer tarefa orquestrada, responda exatamente neste formato enxuto:
- **Agente(s) atuante(s):** [ex.: `@ux-ui` + `@frontend` + `@qa-debug`]
- **O que foi feito:** [resumo prático e direto]
- **Arquivos alterados/criados:** [lista objetiva com links]
- **Como validar:** [passo a passo rápido e comandos para testar no app]
- **Pontos de atenção:** [riscos, pendências ou decisões recomendadas]
