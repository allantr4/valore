# Relatório Automatizado de QA — Valore (`@qa-debug`)

- **Data/Hora (UTC):** 2026-12-07T22:52:59.302Z
- **Veredito:** **🟢 APROVADO**
- **Resumo:** 35/35 aprovados | 0 falhas bloqueadoras (CRÍTICO/ALTO) | 0 ressalvas (MÉDIO/BAIXO)

## Detalhamento das Verificações

| Status | Bloco | Severidade | Verificação | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| ✅ PASS | Core | CRÍTICO | Criação de contas registra initialBalance e balance corretos | accA=1000, accB=500 |
| ✅ PASS | Core | CRÍTICO | Cálculo de receita e despesa mantém precisão exata em centavos | Esperado=1300.15, Obtido=1300.15 |
| ✅ PASS | Core | CRÍTICO | Transferência debita origem e credita destino corretamente | accA=1000, accB=800.15 |
| ✅ PASS | Core | CRÍTICO | Parcelamento 3x de R$ 100,00 fecha centavos exatos e atualiza fatura do cartão | parcelas=33.34+33.33+33.33, soma=100, saldoCartao=-100 |
| ✅ PASS | Core | CRÍTICO | Exclusão de grupo parcelado restaura limite e zera saldo do cartão | saldoCartao=0 |
| ✅ PASS | Core | ALTO | Cofrinho separa e resgata valor mantendo integridade do saldo livre | aposAporte=700.15, aposResgate=800.15 |
| ✅ PASS | Core | CRÍTICO | Exclusão até o último lançamento restaura saldo inicial exato (zero saldo fantasma) | Esperado=1000, Obtido=1000 |
| ✅ PASS | Core | ALTO | Importador Universal classifica CSV com D/C e detecta saldo final | itens=2, saldo=4160.1 |
| ✅ PASS | Desktop 1280x800 | CRÍTICO | Core finance inicializado no renderer | OK |
| ✅ PASS | Desktop 1280x800 | MÉDIO | Aba "dashboard" abre visível e sem overflow horizontal | OK |
| ✅ PASS | Desktop 1280x800 | MÉDIO | Aba "transactions" abre visível e sem overflow horizontal | OK |
| ✅ PASS | Desktop 1280x800 | MÉDIO | Aba "accounts" abre visível e sem overflow horizontal | OK |
| ✅ PASS | Desktop 1280x800 | MÉDIO | Aba "schedules" abre visível e sem overflow horizontal | OK |
| ✅ PASS | Desktop 1280x800 | MÉDIO | Aba "budgets" abre visível e sem overflow horizontal | OK |
| ✅ PASS | Desktop 1280x800 | MÉDIO | Aba "goals" abre visível e sem overflow horizontal | OK |
| ✅ PASS | Desktop 1280x800 | MÉDIO | Aba "categories" abre visível e sem overflow horizontal | OK |
| ✅ PASS | Desktop 1280x800 | ALTO | Modal Nova Transação abre e fecha no Desktop | opened=true, closed=true |
| ✅ PASS | Desktop 1280x800 | ALTO | Modal Importar Extrato abre e fecha no Desktop | opened=true, closed=true |
| ✅ PASS | Mobile 375x812 | ALTO | Mobile sem overflow horizontal (375px) | scrollWidth=375, innerWidth=375 |
| ✅ PASS | Mobile 375x812 | ALTO | Card mobile renderizado com descrição multilinha (sem corte em 1 linha) | cards=4, whiteSpace=normal |
| ✅ PASS | Mobile 375x812 | CRÍTICO | Exclusão do último lançamento limpa cards mobile e restaura saldo inicial (anti-saldo fantasma) | remaining=0, accCardsAfter=0, balance=1000 |
| ✅ PASS | Mobile 375x812 | ALTO | Importador no Mobile exibe cards touch e oculta tabela larga desktop | tableDisplay=none, mobileDisplay=flex, modalWidth=335 |
| ✅ PASS | Mobile 375x812 | ALTO | Modal Nova Transação enquadrado na viewport Mobile (375x812) | w=335, h=731 |
| ✅ PASS | Runtime | CRÍTICO | Zero erros de console JavaScript no renderer | 0 erros |
| ✅ PASS | Runtime | CRÍTICO | Zero crashes ou exceções de processo Electron | 0 exceções |
| ✅ PASS | Paridade | ALTO | src/ui/app.js ↔ Android/www/app.js | Hash idêntico |
| ✅ PASS | Paridade | ALTO | src/core/financeService.js ↔ Android/www/core/financeService.js | Hash idêntico |
| ✅ PASS | Paridade | ALTO | src/ui/index.html ↔ Android/www/index.html | Conteúdo alinhado (normalizado para Mobile) |
| ✅ PASS | Paridade | ALTO | src/ui/styles.css ↔ Android/www/styles.css | Hash idêntico |
| ✅ PASS | Paridade | ALTO | src/ui/app.js ↔ IOs/www/app.js | Hash idêntico |
| ✅ PASS | Paridade | ALTO | src/core/financeService.js ↔ IOs/www/core/financeService.js | Hash idêntico |
| ✅ PASS | Segurança/OTA | ALTO | Cabeçalho User-Agent configurado para GitHub Releases API | Presente |
| ✅ PASS | Segurança/OTA | ALTO | Sanitizador escapeHtml() presente em src/ui/app.js | Ativo |
| ✅ PASS | Distribuição | ALTO | Separação estrita de pastas (Instalador/ sem .apk e Android/ sem .exe) | apksInInst=0, exesInAndroid=0 |
| ✅ PASS | Governança IA | ALTO | Plugin valore-team e todos os 7 agentes especialistas presentes | 7/7 agentes ativos |
