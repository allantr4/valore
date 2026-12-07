/**
 * Valore — Suíte Automatizada do Agente de QA (@qa-debug)
 * Executa 3 blocos profundos em modo sandbox (nunca altera dados reais do usuário):
 *  [1] Regressão Contábil do Core (financeService.js)
 *  [2] Runtime Electron Dual-Viewport (Desktop 1280x800 + Mobile 375x812)
 *  [3] Auditoria de Paridade Multiplataforma, Segurança Estática & Pastas
 * Gera relatório consolidado em docs/qa_report_latest.md e retorna exit code 0 (aprovado) ou 1 (reprovado).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const results = [];

function record(block, name, ok, detail = '', severity = 'ALTO') {
  results.push({ block, name, ok: !!ok, detail, severity });
  const icon = ok ? '\x1b[32m✔ [PASS]\x1b[0m' : (severity === 'MÉDIO' || severity === 'BAIXO' ? '\x1b[33m⚠ [WARN]\x1b[0m' : '\x1b[31m✖ [FAIL]\x1b[0m');
  console.log(`${icon} [${block}] ${name}${detail ? ' — ' + detail : ''}`);
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

async function runCoreAccountingRegression() {
  console.log('\n[1/3] Executando Regressão Contábil do Core (FinanceService)...');
  const { FinanceService } = require('../src/core/financeService.js');
  const mockStorage = {
    data: null,
    async get() { return this.data; },
    async load() { return this.data; },
    async save(d) { this.data = JSON.parse(JSON.stringify(d)); return { success: true }; }
  };

  const fsInst = new FinanceService(mockStorage);
  await fsInst.init();

  // 1. Criação de conta e saldo inicial
  const accA = await fsInst.addAccount({ name: 'Conta A QA', type: 'checking', bankId: 'itau', balance: 1000 });
  const accB = await fsInst.addAccount({ name: 'Conta B QA', type: 'checking', bankId: 'nubank', balance: 500 });
  record('Core', 'Criação de contas registra initialBalance e balance corretos',
    accA.balance === 1000 && accA.initialBalance === 1000 && accB.balance === 500,
    `accA=${accA.balance}, accB=${accB.balance}`, 'CRÍTICO');

  // 2. Receita + Despesa com casas decimais (precisão round2)
  const txInc = await fsInst.addTransaction({ description: 'Salário QA', amount: 500.25, type: 'income', categoryId: 'cat-1', accountId: accA.id, date: '2026-12-01' });
  const txExp = await fsInst.addTransaction({ description: 'Mercado QA', amount: 200.10, type: 'expense', categoryId: 'cat-3', accountId: accA.id, date: '2026-12-02' });
  const accAAfterOps = fsInst.state.accounts.find(a => a.id === accA.id);
  record('Core', 'Cálculo de receita e despesa mantém precisão exata em centavos',
    accAAfterOps.balance === 1300.15,
    `Esperado=1300.15, Obtido=${accAAfterOps.balance}`, 'CRÍTICO');

  // 3. Transferência entre contas
  const txTransf = await fsInst.addTransaction({
    description: 'Transferência QA',
    amount: 300.15,
    type: 'transfer',
    fromAccountId: accA.id,
    toAccountId: accB.id,
    date: '2026-12-03'
  });
  const accA2 = fsInst.state.accounts.find(a => a.id === accA.id);
  const accB2 = fsInst.state.accounts.find(a => a.id === accB.id);
  record('Core', 'Transferência debita origem e credita destino corretamente',
    accA2.balance === 1000 && accB2.balance === 800.15,
    `accA=${accA2.balance}, accB=${accB2.balance}`, 'CRÍTICO');

  // 4. Parcelamento com compensação de dízima/centavo (Penny Rounding: 100 / 3 = 33.33 + 33.33 + 33.34)
  const card = await fsInst.addAccount({ name: 'Cartão QA', type: 'credit', bankId: 'nubank', limit: 3000, closingDay: 10, dueDay: 17, balance: 0 });
  const txInst = await fsInst.addTransaction({
    description: 'Compra Parcelada QA',
    amount: 100,
    type: 'expense',
    categoryId: 'cat-3',
    accountId: card.id,
    date: '2026-12-04',
    installments: 3,
    installmentValueType: 'total'
  });
  const instTxs = fsInst.state.transactions.filter(t => t.installmentGroupId === txInst.installmentGroupId);
  const instSum = Number(instTxs.reduce((s, t) => s + t.amount, 0).toFixed(2));
  const cardAfter = fsInst.state.accounts.find(a => a.id === card.id);
  record('Core', 'Parcelamento 3x de R$ 100,00 fecha centavos exatos e atualiza fatura do cartão',
    instTxs.length === 3 && instSum === 100 && Math.abs(cardAfter.balance) === 100,
    `parcelas=${instTxs.map(t => t.amount).join('+')}, soma=${instSum}, saldoCartao=${cardAfter.balance}`, 'CRÍTICO');

  // 5. Exclusão de grupo parcelado zera dívida do cartão
  await fsInst.deleteTransactionGroup(txInst.installmentGroupId);
  const cardCleared = fsInst.state.accounts.find(a => a.id === card.id);
  record('Core', 'Exclusão de grupo parcelado restaura limite e zera saldo do cartão',
    cardCleared.balance === 0,
    `saldoCartao=${cardCleared.balance}`, 'CRÍTICO');

  // 6. Cofrinho / Reserva
  try {
    const vault = await fsInst.createVault({ accountId: accB.id, name: 'Reserva QA', target: 1000, initialDeposit: 100 });
    const accBVault = fsInst.state.accounts.find(a => a.id === accB.id);
    const balAfterDeposit = accBVault.balance;
    await fsInst.withdrawFromVault(vault.id, 100);
    const accBVaultAfter = fsInst.state.accounts.find(a => a.id === accB.id);
    record('Core', 'Cofrinho separa e resgata valor mantendo integridade do saldo livre',
      balAfterDeposit === 700.15 && accBVaultAfter.balance === 800.15,
      `aposAporte=${balAfterDeposit}, aposResgate=${accBVaultAfter.balance}`, 'ALTO');
  } catch (vErr) {
    record('Core', 'Fluxo de Cofrinho/Reserva sem exceção', false, vErr.message, 'ALTO');
  }

  // 7. Regressão Anti-Saldo Fantasma ao excluir até o último lançamento (mesmo após conciliação artificial)
  accA2.balance = 9876.54; // simula conciliação de extrato antes de deletar tudo
  await fsInst.deleteTransaction(txInc.id);
  await fsInst.deleteTransaction(txExp.id);
  await fsInst.deleteTransaction(txTransf.id);
  const accAFinal = fsInst.state.accounts.find(a => a.id === accA.id);
  record('Core', 'Exclusão até o último lançamento restaura saldo inicial exato (zero saldo fantasma)',
    accAFinal.balance === 1000,
    `Esperado=1000, Obtido=${accAFinal.balance}`, 'CRÍTICO');

  // 8. Importador Universal (OFX + PDF + CSV)
  const sampleCsv = 'Data;Descrição;Valor;D/C\n05/12/2026;PIX RECEBIDO CLIENTE;1.250,00;C\n06/12/2026;COMPRA FARMACIA;89,90;D\nSaldo Final: R$ 4.160,10';
  const parsedCsv = fsInst.parseCSV(sampleCsv);
  record('Core', 'Importador Universal classifica CSV com D/C e detecta saldo final',
    parsedCsv.length === 2 && parsedCsv[0].type === 'income' && parsedCsv[1].type === 'expense' && parsedCsv.detectedStatementBalance === 4160.10,
    `itens=${parsedCsv.length}, saldo=${parsedCsv.detectedStatementBalance}`, 'ALTO');
}

function runElectronDualViewportRuntime() {
  console.log('\n[2/3] Executando Runtime Electron Headless (Desktop 1280x800 + Mobile 375x812)...');
  let electronPath;
  try {
    electronPath = require('electron');
  } catch (e) {
    record('Runtime', 'Binário Electron disponível para testes headless', false, e.message, 'CRÍTICO');
    return;
  }

  const runtimeScript = path.join(__dirname, 'qa_electron_runtime.js');
  const outFile = path.join(rootDir, 'docs/.qa_runtime_tmp.json');
  const logFile = path.join(rootDir, 'docs/.qa_runtime_tmp.log');
  if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
  if (fs.existsSync(logFile)) fs.unlinkSync(logFile);

  const env = {
    ...process.env,
    ELECTRON_ENABLE_LOGGING: '1',
    VALORE_QA_OUT_FILE: outFile,
    VALORE_QA_LOG_FILE: logFile
  };
  delete env.ELECTRON_RUN_AS_NODE;

  const proc = spawnSync(electronPath, [runtimeScript], {
    env,
    encoding: 'utf8',
    timeout: 35000
  });

  let data = null;
  if (fs.existsSync(outFile)) {
    try {
      data = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    } catch (err) {
      record('Runtime', 'Parse do JSON de diagnóstico Electron', false, err.message, 'CRÍTICO');
      return;
    } finally {
      try { fs.unlinkSync(outFile); } catch (_) {}
    }
  } else {
    const traceInfo = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8').trim().replace(/\r?\n/g, ' | ') : 'sem trace';
    record('Runtime', 'Execução do Runtime Electron Headless retornou payload válido', false,
      `exitCode=${proc.status} | trace=${traceInfo.slice(-300)}`, 'CRÍTICO');
    try { if (fs.existsSync(logFile)) fs.unlinkSync(logFile); } catch (_) {}
    return;
  }
  try { if (fs.existsSync(logFile)) fs.unlinkSync(logFile); } catch (_) {}

  (data.desktopChecks || []).forEach(c => record('Desktop 1280x800', c.name, c.ok, c.detail, c.severity));
  (data.mobileChecks || []).forEach(c => record('Mobile 375x812', c.name, c.ok, c.detail, c.severity));

  record('Runtime', 'Zero erros de console JavaScript no renderer',
    (data.consoleErrors || []).length === 0,
    (data.consoleErrors || []).length > 0 ? JSON.stringify(data.consoleErrors.slice(0, 3)) : '0 erros', 'CRÍTICO');

  record('Runtime', 'Zero crashes ou exceções de processo Electron',
    (data.runtimeExceptions || []).length === 0,
    (data.runtimeExceptions || []).length > 0 ? JSON.stringify(data.runtimeExceptions) : '0 exceções', 'CRÍTICO');
}

function runParityAndSecurityAudit() {
  console.log('\n[3/3] Executando Auditoria de Paridade, Segurança e Separação de Pastas...');

  // 1. Paridade de arquivos críticos Desktop <-> Android <-> iOS
  const parityPairs = [
    ['src/ui/app.js', 'Android/www/app.js'],
    ['src/core/financeService.js', 'Android/www/core/financeService.js'],
    ['src/ui/index.html', 'Android/www/index.html'],
    ['src/ui/styles.css', 'Android/www/styles.css'],
    ['src/ui/app.js', 'IOs/www/app.js'],
    ['src/core/financeService.js', 'IOs/www/core/financeService.js']
  ];

  for (const [srcRel, dstRel] of parityPairs) {
    const srcAbs = path.join(rootDir, srcRel);
    const dstAbs = path.join(rootDir, dstRel);
    if (!fs.existsSync(srcAbs) || !fs.existsSync(dstAbs)) {
      record('Paridade', `${srcRel} ↔ ${dstRel}`, false, 'Arquivo ausente', 'ALTO');
    } else if (srcRel.endsWith('index.html')) {
      // Normaliza a diferença intencional do sync_from_desktop.js (../core/ -> core/)
      const normSrc = fs.readFileSync(srcAbs, 'utf8').replace(/src="\.\.\/core\//g, 'src="core/');
      const normDst = fs.readFileSync(dstAbs, 'utf8').replace(/src="\.\.\/core\//g, 'src="core/');
      const same = normSrc === normDst;
      record('Paridade', `${srcRel} ↔ ${dstRel}`, same, same ? 'Conteúdo alinhado (normalizado para Mobile)' : 'Divergência detectada — rode sync_from_desktop.js', 'ALTO');
    } else {
      const same = sha256(srcAbs) === sha256(dstAbs);
      record('Paridade', `${srcRel} ↔ ${dstRel}`, same, same ? 'Hash idêntico' : 'Divergência detectada — rode sync_from_desktop.js', 'ALTO');
    }
  }

  // 2. Protocolo Anti-Looping OTA: User-Agent presente em chamadas à API GitHub
  const appJs = fs.readFileSync(path.join(rootDir, 'src/ui/app.js'), 'utf8');
  const mainJs = fs.readFileSync(path.join(rootDir, 'src/main/main.js'), 'utf8');
  const hasUserAgent = /Valore-Finance-App\//.test(appJs) || /Valore-Finance-App\//.test(mainJs);
  record('Segurança/OTA', 'Cabeçalho User-Agent configurado para GitHub Releases API', hasUserAgent, hasUserAgent ? 'Presente' : 'Ausente (risco HTTP 403)', 'ALTO');

  // 3. Presença da função escapeHtml para prevenção de XSS
  const hasEscapeHtml = appJs.includes('function escapeHtml(');
  record('Segurança/OTA', 'Sanitizador escapeHtml() presente em src/ui/app.js', hasEscapeHtml, hasEscapeHtml ? 'Ativo' : 'Ausente', 'ALTO');

  // 4. Separação estrita de pastas (Instalador/ só .exe, Android/ só .apk)
  const instDir = path.join(rootDir, 'Instalador');
  const androidDir = path.join(rootDir, 'Android');
  const apksInInst = fs.existsSync(instDir) ? fs.readdirSync(instDir).filter(f => f.toLowerCase().endsWith('.apk')) : [];
  const exesInAndroid = fs.existsSync(androidDir) ? fs.readdirSync(androidDir).filter(f => f.toLowerCase().endsWith('.exe')) : [];
  record('Distribuição', 'Separação estrita de pastas (Instalador/ sem .apk e Android/ sem .exe)',
    apksInInst.length === 0 && exesInAndroid.length === 0,
    `apksInInst=${apksInInst.length}, exesInAndroid=${exesInAndroid.length}`, 'ALTO');

  // 5. Integridade do Plugin da Equipe de 7 Agentes
  const pluginDir = path.join(rootDir, '.agents/plugins/valore-team');
  const expectedAgents = ['architect.md', 'ux-ui.md', 'frontend.md', 'backend.md', 'code-review.md', 'qa-debug.md', 'devops.md'];
  const missingAgents = expectedAgents.filter(a => !fs.existsSync(path.join(pluginDir, 'agents', a)));
  const pluginManifestOk = fs.existsSync(path.join(pluginDir, 'plugin.json'));
  record('Governança IA', 'Plugin valore-team e todos os 7 agentes especialistas presentes',
    pluginManifestOk && missingAgents.length === 0,
    missingAgents.length === 0 ? '7/7 agentes ativos' : `Ausentes: ${missingAgents.join(', ')}`, 'ALTO');
}

function writeMarkdownReport() {
  const passed = results.filter(r => r.ok).length;
  const criticalFails = results.filter(r => !r.ok && (r.severity === 'CRÍTICO' || r.severity === 'ALTO'));
  const warnings = results.filter(r => !r.ok && (r.severity === 'MÉDIO' || r.severity === 'BAIXO'));

  let verdict = '🟢 APROVADO';
  if (criticalFails.length > 0) verdict = '🔴 REPROVADO';
  else if (warnings.length > 0) verdict = '🟡 APROVADO COM RESSALVAS';

  const now = new Date().toISOString();
  const lines = [
    '# Relatório Automatizado de QA — Valore (`@qa-debug`)',
    '',
    `- **Data/Hora (UTC):** ${now}`,
    `- **Veredito:** **${verdict}**`,
    `- **Resumo:** ${passed}/${results.length} aprovados | ${criticalFails.length} falhas bloqueadoras (CRÍTICO/ALTO) | ${warnings.length} ressalvas (MÉDIO/BAIXO)`,
    '',
    '## Detalhamento das Verificações',
    '',
    '| Status | Bloco | Severidade | Verificação | Evidência |',
    '| :--- | :--- | :--- | :--- | :--- |'
  ];

  for (const r of results) {
    const st = r.ok ? '✅ PASS' : (r.severity === 'MÉDIO' || r.severity === 'BAIXO' ? '⚠️ WARN' : '❌ FAIL');
    const safeDetail = String(r.detail || 'OK').replace(/\|/g, '\\|').replace(/\n/g, ' ');
    lines.push(`| ${st} | ${r.block} | ${r.severity} | ${r.name} | ${safeDetail} |`);
  }

  const docsDir = path.join(rootDir, 'docs');
  if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, 'qa_report_latest.md'), lines.join('\n') + '\n', 'utf8');

  console.log('\n======================================================');
  console.log(`   VEREDITO @qa-debug: ${verdict}`);
  console.log(`   Total: ${passed}/${results.length} PASS | ${criticalFails.length} FAIL | ${warnings.length} WARN`);
  console.log('   Relatório salvo em: docs/qa_report_latest.md');
  console.log('======================================================\n');

  return criticalFails.length === 0;
}

(async () => {
  console.log('\n======================================================');
  console.log('   🛡️  Valore QA Agent (@qa-debug) — Auditoria Total   ');
  console.log('======================================================');

  try {
    await runCoreAccountingRegression();
    runElectronDualViewportRuntime();
    runParityAndSecurityAudit();
    const ok = writeMarkdownReport();
    process.exit(ok ? 0 : 1);
  } catch (err) {
    console.error('Erro fatal na suíte de QA:', err);
    process.exit(1);
  }
})();
