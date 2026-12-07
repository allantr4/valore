/**
 * Valore QA Agent — Runtime Electron Headless Dual-Viewport (Desktop 1280x800 + Mobile 375x812)
 * Opera 100% em sandbox de memória (nunca lê nem sobrescreve o financial_data.json real do usuário).
 * Retorna JSON estruturado via stdout delimitado por marcadores para consumo do scripts/qa_agent_suite.js.
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const outFile = process.env.VALORE_QA_OUT_FILE || path.join(__dirname, '../docs/.qa_runtime_tmp.json');
const logFile = process.env.VALORE_QA_LOG_FILE || '';
function trace(msg) {
  if (logFile) {
    try { fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`); } catch (_) {}
  }
}
trace('0 script-top');

let win;
const consoleErrors = [];
const consoleWarns = [];
const runtimeExceptions = [];

app.whenReady().then(async () => {
  try {
    trace('app.whenReady');
    // Storage 100% isolado em memória (sandbox segura — protege os dados reais do usuário)
    let memoryDb = null;

    ipcMain.handle('storage:load', async () => memoryDb);
    ipcMain.handle('storage:save', async (_e, data) => {
      memoryDb = data;
      return { success: true };
    });
    ipcMain.handle('theme:get-system', async () => 'dark');
    ipcMain.handle('sync:get-status', async () => ({ running: false, url: '', pin: '000000' }));
    ipcMain.handle('sync:regenerate-pin', async () => ({ pin: '123456' }));
    ipcMain.handle('storage:restore-backup', async () => ({ success: false }));
    ipcMain.handle('shell:open-external', async () => true);
    ipcMain.handle('pdf:parse-buffer', async () => ({ success: false, text: '' }));
    ipcMain.handle('pin:get', async () => null);
    ipcMain.handle('pin:verify', async () => true);
    ipcMain.handle('update:check', async () => ({ updateAvailable: false }));

    win = new BrowserWindow({
      width: 1280,
      height: 800,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, '../src/main/preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    });

  win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (level === 3) {
      // Ignora erros de rede externos (ex.: verificação OTA offline) que não são bugs de runtime
      if (!/ERR_INTERNET_DISCONNECTED|Failed to fetch|net::ERR_/i.test(message)) {
        consoleErrors.push({ message, line, sourceId });
      }
    } else if (level === 2) {
      consoleWarns.push({ message, line, sourceId });
    }
  });

  win.webContents.on('crashed', (e) => {
    runtimeExceptions.push({ type: 'crashed', details: String(e) });
  });

  win.webContents.on('render-process-gone', (_e, details) => {
    runtimeExceptions.push({ type: 'render-process-gone', details: JSON.stringify(details) });
  });

  const indexPath = path.join(__dirname, '../src/ui/index.html');
  trace('1 loadFile');
  await win.loadFile(indexPath);
  trace('2 loaded, waiting 1200ms');
  await new Promise(r => setTimeout(r, 1200));
  trace('3 running desktop JS');

  // === FASE 1: DESKTOP (1280x800) ===
  const desktopResult = await win.webContents.executeJavaScript(`
    (async () => {
      const checks = [];
      const addCheck = (name, ok, detail = '', severity = 'ALTO') => {
        checks.push({ viewport: 'Desktop 1280x800', name, ok: !!ok, detail, severity });
      };

      addCheck('Core finance inicializado no renderer', typeof finance !== 'undefined' && !!finance.state, '', 'CRÍTICO');

      // Navegação nas abas principais + medição de overflow horizontal
      const tabs = ['dashboard', 'transactions', 'accounts', 'schedules', 'budgets', 'goals', 'categories'];
      for (const tab of tabs) {
        try {
          const navEl = document.querySelector('.sidebar .nav-item[data-tab="' + tab + '"]');
          if (!navEl) {
            addCheck('Aba "' + tab + '" presente na sidebar', false, 'Seletor não encontrado', 'ALTO');
            continue;
          }
          navEl.click();
          await new Promise(r => setTimeout(r, 120));
          const view = document.getElementById('view-' + tab);
          const visible = view && window.getComputedStyle(view).display !== 'none';
          const overflowX = document.documentElement.scrollWidth > (window.innerWidth + 2);
          addCheck(
            'Aba "' + tab + '" abre visível e sem overflow horizontal',
            visible && !overflowX,
            visible ? (overflowX ? 'scrollWidth=' + document.documentElement.scrollWidth + ' > innerWidth=' + window.innerWidth : 'OK') : 'View oculta',
            visible ? 'MÉDIO' : 'ALTO'
          );
        } catch (err) {
          addCheck('Aba "' + tab + '" sem exceção', false, err.message, 'CRÍTICO');
        }
      }

      // Validação de abertura e fechamento dos modais principais
      const modals = [
        { openId: 'btnOpenNewTxModal', modalId: 'txModal', closeId: 'btnCloseTxModal', label: 'Modal Nova Transação' },
        { openId: 'btnOpenImportModal', modalId: 'importModal', closeId: 'btnImportModalClose', label: 'Modal Importar Extrato' }
      ];
      for (const m of modals) {
        try {
          const btnOpen = document.getElementById(m.openId);
          const modal = document.getElementById(m.modalId);
          const btnClose = document.getElementById(m.closeId);
          if (btnOpen && modal) {
            btnOpen.click();
            await new Promise(r => setTimeout(r, 150));
            const opened = modal.classList.contains('open');
            if (btnClose) btnClose.click();
            await new Promise(r => setTimeout(r, 100));
            const closed = !modal.classList.contains('open');
            addCheck(m.label + ' abre e fecha no Desktop', opened && closed, 'opened=' + opened + ', closed=' + closed, 'ALTO');
          } else {
            addCheck(m.label + ' encontrado no DOM', false, 'Elemento ausente', 'ALTO');
          }
        } catch (err) {
          addCheck(m.label + ' sem erro', false, err.message, 'CRÍTICO');
        }
      }

      return checks;
    })()
  `);

  trace('4 desktop done, resizing to 375x812');
  // === FASE 2: MOBILE VERTICAL (375x812) ===
  win.setContentSize(375, 812);
  await new Promise(r => setTimeout(r, 350));
  trace('5 running mobile JS');

  const mobileResult = await win.webContents.executeJavaScript(`
    (async () => {
      const checks = [];
      const addCheck = (name, ok, detail = '', severity = 'ALTO') => {
        checks.push({ viewport: 'Mobile 375x812', name, ok: !!ok, detail, severity });
      };

      window.dispatchEvent(new Event('resize'));
      await new Promise(r => setTimeout(r, 200));

      // 1. Verifica ausência de estouro horizontal no mobile
      const overflowMobile = document.documentElement.scrollWidth > (window.innerWidth + 2);
      addCheck(
        'Mobile sem overflow horizontal (375px)',
        !overflowMobile,
        'scrollWidth=' + document.documentElement.scrollWidth + ', innerWidth=' + window.innerWidth,
        'ALTO'
      );

      // 2. Fluxo CRUD Mobile completo + Teste de Regressão do Bug do Último Lançamento & Descrição Longa
      try {
        const qaAcc = await finance.addAccount({
          name: 'Conta QA Mobile',
          type: 'checking',
          bankId: 'itau',
          balance: 1000
        });

        const longDesc = 'PIX ENVIADO SUPERMERCADO ATACADAO EXTRA DESCRICAO MUITO LONGA PARA TESTE DE QUEBRA EM DUAS LINHAS NO MOBILE';
        const qaTx = await finance.addTransaction({
          description: longDesc,
          amount: 123.45,
          type: 'expense',
          categoryId: (finance.state.categories && finance.state.categories[0]) ? finance.state.categories[0].id : 'cat-1',
          accountId: qaAcc.id,
          date: '2026-12-07'
        });

        // Navega para Transações e valida renderização do card mobile + quebra de texto
        const txNav = document.querySelector('.sidebar .nav-item[data-tab="transactions"]');
        if (txNav) txNav.click();
        await new Promise(r => setTimeout(r, 150));
        if (typeof renderTransactionsView === 'function') renderTransactionsView();
        await new Promise(r => setTimeout(r, 150));

        const txMobileContainer = document.getElementById('txBankMobileListContainer');
        const cardsBefore = txMobileContainer ? txMobileContainer.querySelectorAll('.bank-mobile-tx-card').length : 0;
        const titleEl = txMobileContainer ? txMobileContainer.querySelector('.bank-mobile-tx-title') : null;
        const titleStyle = titleEl ? window.getComputedStyle(titleEl) : null;
        const allowsMultiline = titleStyle ? (titleStyle.whiteSpace !== 'nowrap') : false;

        addCheck(
          'Card mobile renderizado com descrição multilinha (sem corte em 1 linha)',
          cardsBefore >= 1 && allowsMultiline,
          'cards=' + cardsBefore + ', whiteSpace=' + (titleStyle ? titleStyle.whiteSpace : 'n/a'),
          'ALTO'
        );

        // Exclui o único lançamento da conta QA e verifica limpeza do container mobile + restauração do saldo
        await finance.deleteTransaction(qaTx.id);
        // Remove todas as transações residuais do estado sandbox para validar empty state real
        const remainingForAcc = finance.state.transactions.filter(t => t.accountId === qaAcc.id);
        const accAfter = finance.state.accounts.find(a => a.id === qaAcc.id);

        // Testa empty state na tela da conta (renderSelectedAccountDetails)
        if (typeof window.handleSelectAccount === 'function') {
          window.handleSelectAccount(qaAcc.id);
          await new Promise(r => setTimeout(r, 150));
        }
        const accMobileContainer = document.getElementById('accBankMobileListContainer');
        const accCardsAfter = accMobileContainer ? accMobileContainer.querySelectorAll('.bank-mobile-tx-card').length : 0;

        addCheck(
          'Exclusão do último lançamento limpa cards mobile e restaura saldo inicial (anti-saldo fantasma)',
          remainingForAcc.length === 0 && accCardsAfter === 0 && accAfter && Math.abs(accAfter.balance - 1000) < 0.01,
          'remaining=' + remainingForAcc.length + ', accCardsAfter=' + accCardsAfter + ', balance=' + (accAfter ? accAfter.balance : 'n/a'),
          'CRÍTICO'
        );

        // Fecha sheet de detalhes se aberta
        if (typeof window.closeAccountDetails === 'function') window.closeAccountDetails(false);
      } catch (err) {
        addCheck('Fluxo CRUD Mobile sem exceção', false, err.message, 'CRÍTICO');
      }

      // 3. Validação Responsiva do Importador de Extratos no Mobile
      try {
        const btnImport = document.getElementById('btnOpenImportModal');
        const importModal = document.getElementById('importModal');
        const previewContainer = document.getElementById('importPreviewContainer');
        const tableWrap = document.querySelector('.import-preview-table-wrap');
        const mobilePreview = document.getElementById('importMobilePreviewList');
        const btnCloseImport = document.getElementById('btnImportModalClose');

        if (btnImport && importModal && previewContainer && tableWrap && mobilePreview) {
          btnImport.click();
          await new Promise(r => setTimeout(r, 150));
          previewContainer.style.display = 'flex';
          await new Promise(r => setTimeout(r, 100));

          const tableDisplay = window.getComputedStyle(tableWrap).display;
          const mobileDisplay = window.getComputedStyle(mobilePreview).display;
          const modalCard = importModal.querySelector('.modal-card');
          const rect = modalCard ? modalCard.getBoundingClientRect() : null;
          const fitsWidth = rect ? (rect.width <= 375 + 2) : false;

          addCheck(
            'Importador no Mobile exibe cards touch e oculta tabela larga desktop',
            tableDisplay === 'none' && mobileDisplay === 'flex' && fitsWidth,
            'tableDisplay=' + tableDisplay + ', mobileDisplay=' + mobileDisplay + ', modalWidth=' + (rect ? Math.round(rect.width) : 'n/a'),
            'ALTO'
          );

          if (btnCloseImport) btnCloseImport.click();
          await new Promise(r => setTimeout(r, 100));
        } else {
          addCheck('Estrutura responsiva do #importModal existe no DOM', false, 'Containers não encontrados', 'ALTO');
        }
      } catch (err) {
        addCheck('Teste mobile do importador sem exceção', false, err.message, 'CRÍTICO');
      }

      // 4. Validação de enquadramento do modal de transação no Mobile
      try {
        const btnNewTx = document.getElementById('btnOpenNewTxModal');
        const txModal = document.getElementById('txModal');
        const btnCloseTx = document.getElementById('btnCloseTxModal');
        if (btnNewTx && txModal) {
          btnNewTx.click();
          await new Promise(r => setTimeout(r, 150));
          const card = txModal.querySelector('.modal-card');
          const rect = card ? card.getBoundingClientRect() : null;
          const okWidth = rect ? (rect.width <= 375 + 2) : false;
          const okHeight = rect ? (rect.height <= 812 + 2) : false;
          addCheck(
            'Modal Nova Transação enquadrado na viewport Mobile (375x812)',
            txModal.classList.contains('open') && okWidth && okHeight,
            rect ? ('w=' + Math.round(rect.width) + ', h=' + Math.round(rect.height)) : 'sem rect',
            'ALTO'
          );
          if (btnCloseTx) btnCloseTx.click();
          await new Promise(r => setTimeout(r, 100));
        }
      } catch (err) {
        addCheck('Modal Nova Transação Mobile sem exceção', false, err.message, 'CRÍTICO');
      }

      return checks;
    })()
  `);

  const payload = {
    desktopChecks: desktopResult,
    mobileChecks: mobileResult,
    consoleErrors,
    consoleWarnsCount: consoleWarns.length,
    runtimeExceptions
  };

  trace('6 writing payload to ' + outFile);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');
  console.log('__VALORE_QA_JSON_START__');
  console.log(JSON.stringify(payload));
  console.log('__VALORE_QA_JSON_END__');

  app.exit(0);
  } catch (fatalErr) {
    trace('FATAL: ' + String(fatalErr && fatalErr.stack || fatalErr));
    try {
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      fs.writeFileSync(outFile, JSON.stringify({
        desktopChecks: [],
        mobileChecks: [],
        consoleErrors,
        consoleWarnsCount: consoleWarns.length,
        runtimeExceptions: [...runtimeExceptions, { type: 'fatal', details: String(fatalErr && fatalErr.stack || fatalErr) }]
      }, null, 2), 'utf8');
    } catch (_) {}
    app.exit(1);
  }
});
