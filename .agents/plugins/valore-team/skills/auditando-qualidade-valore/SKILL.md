---
name: auditando-qualidade-valore
description: Executa auditoria completa de qualidade, regressão contábil, runtime Electron dual-viewport (Desktop e Mobile) e paridade multiplataforma no aplicativo Valore. Use quando o usuário pedir para testar o app, verificar qualidade, acionar o @qa-debug ou validar o sistema antes de uma release.
---

# Auditando a Qualidade do Valore (`@qa-debug`)

## Quando usar esta skill
- Sempre que o usuário solicitar auditoria de qualidade, verificação geral de funcionamento ou caça a bugs no Valore.
- Antes de qualquer commit de release, tag ou compilação dos instaladores Windows (`.exe`) e Android (`.apk`).
- Após corrigir bugs críticos em transações, saldos, cartões, importação de extratos ou layout mobile.

## Checklist de Auditoria em 7 Dimensões

Copie e execute em ordem (loop **Planejar → Validar → Reportar**):

- [ ] **Dimensão 1 — Sintaxe, Integridade e Paridade de Versão (`npm run test:verify`):**
  ```bash
  npm run test:verify
  ```
  Confirmar código de saída `0` em todos os 6 estágios (sintaxe JS Desktop/Android/iOS, `DOMContentLoaded`/`initApp()`, 5 pontos de versão, scrollbars/ergonomia CSS, paridade de IDs e parsers bancários).

- [ ] **Dimensão 2 — Suíte Profunda de QA em Sandbox (`npm run test:qa`):**
  ```bash
  npm run test:qa
  ```
  Esta suíte executa automaticamente em memória isolada (sem tocar `financial_data.json` real do usuário):
  1. **Regressão Contábil do Core (`financeService.js`):** contas, receitas, despesas, transferências, parcelamentos com compensação de centavos (*penny rounding*), cartão de crédito/fatura, cofrinhos/reservas, exclusão do último lançamento (anti-saldo fantasma) e parsers OFX/PDF/CSV/Tabular.
  2. **Runtime Electron Dual-Viewport (`1280x800` Desktop e `375x812` Mobile):**
     - Navegação por abas principais com **zero erros de console** e **zero exceções**.
     - Medição de **overflow horizontal** (`scrollWidth <= innerWidth + 1`).
     - Abertura/fechamento de modais críticos (`#txModal`, `#accountModal`, `#importModal`) checando se o botão principal permanece dentro da altura da tela.
     - Fluxo CRUD real em memória: criar lançamento -> validar renderização -> excluir último lançamento -> validar limpeza da lista mobile e restauração do saldo.
     - Validação dos cards touch mobile no importador de extratos (`#importMobilePreviewList`) e recolhimento da dropzone.
  3. **Auditoria de Paridade & Pastas:** comparação de arquivos críticos entre `src/`, `Android/www/` e `IOs/www/` + validação de separação estrita (`Instalador/` só `.exe`, `Android/` só `.apk`).

- [ ] **Dimensão 3 — Inspeção do Relatório Gerado:**
  Ler `docs/qa_report_latest.md` para revisar todos os itens `PASS`, `WARN` e `FAIL`.

- [ ] **Dimensão 4 — Diagnóstico E2E Complementar (se houver alteração de navegação/abas):**
  ```bash
  npm run test:e2e
  ```

- [ ] **Dimensão 5 — Auditoria de Segurança e Resiliência:**
  Verificar se novas renderizações HTML usam `escapeHtml()`, se não há segredos hardcoded e se chamadas OTA do GitHub incluem cabeçalho `User-Agent`.

- [ ] **Dimensão 6 — Regressão de Bugs Reportados:**
  Se a auditoria foi motivada por um bug específico, confirmar que existe um teste automatizado cobrindo o cenário em `scripts/qa_agent_suite.js` ou `scripts/verify_all.js`.

- [ ] **Dimensão 7 — Emissão do Parecer com Semáforo:**
  - `🟢 APROVADO`: 0 falhas `CRÍTICO`/`ALTO`, código de saída `0` nas suítes.
  - `🟡 APROVADO COM RESSALVAS`: 0 falhas bloqueadoras, mas há alertas `MÉDIO`/`BAIXO` documentados.
  - `🔴 REPROVADO`: qualquer falha `CRÍTICO`/`ALTO` — bloquear commit/release e acionar `@frontend` ou `@backend` com causa raiz exata.

## Tratamento de Erros
- Se `npm run test:qa` retornar código diferente de `0`, ler primeiro `docs/qa_report_latest.md` para localizar exatamente qual bloco (Core, Desktop, Mobile ou Paridade) falhou antes de editar qualquer arquivo.
- Nunca silenciar ou remover um teste falho para "passar" na suíte; corrigir a causa raiz real no código-fonte.

## Recursos
- Script principal de QA: `scripts/qa_agent_suite.js`
- Verificador pré-commit: `scripts/verify_all.js`
- Runner E2E: `scripts/test_e2e_runner.js`
- Último relatório gerado: `docs/qa_report_latest.md`
