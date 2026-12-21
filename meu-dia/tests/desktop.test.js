'use strict';
// Testes do aplicativo de Windows (Electron). Precisam de tela: no Linux use `xvfb-run -a npm test`.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { _electron } = require('playwright');
const { pkg } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const NO_SCREEN = process.platform === 'linux' && !process.env.DISPLAY;
const skip = NO_SCREEN ? 'sem tela (use xvfb-run -a)' : false;
let electronBin = null;
try { electronBin = require('electron'); } catch (e) { /* electron não instalado */ }
const skipAll = skip || (electronBin ? false : 'electron não instalado');

const tmpData = () => fs.mkdtempSync(path.join(os.tmpdir(), 'meudia-test-'));
const launchEnv = (dir) => ({ ...process.env, MEUDIA_USER_DATA: dir });
const launch = (dir) => _electron.launch({ executablePath: electronBin, args: ['--no-sandbox', ROOT], env: launchEnv(dir) });

async function pages(app) {
  // espera as duas janelas (principal e captura) existirem
  for (let i = 0; i < 100 && app.windows().length < 2; i++) await new Promise((r) => setTimeout(r, 100));
  const all = app.windows();
  const cap = all.find((p) => p.url().includes('capture=1'));
  const main = all.find((p) => !p.url().includes('capture=1'));
  assert.ok(main && cap, 'janela principal e de captura devem existir');
  await main.waitForLoadState('load');
  await cap.waitForLoadState('load');
  return { main, cap };
}

test('desktop: abre, carrega e mostra a versão', { skip: skipAll }, async () => {
  const dir = tmpData();
  const app = await launch(dir);
  try {
    const { main } = await pages(app);
    const errors = [];
    main.on('pageerror', (e) => errors.push(String(e)));
    assert.equal(await main.evaluate(() => DESKTOP), true);
    assert.equal(await main.evaluate(() => CAPTURE_ONLY), false);
    assert.equal(await main.textContent('#appVer'), 'v' + pkg.version);
    assert.deepEqual(errors, []);
  } finally { await app.close(); }
});

test('desktop: os dados persistem entre execuções', { skip: skipAll }, async () => {
  const dir = tmpData();
  let app = await launch(dir);
  try {
    const { main } = await pages(app);
    await main.fill('#q', 'Tarefa persistente');
    await main.press('#q', 'Enter');
    await main.waitForSelector('text=Tarefa persistente');
    await main.evaluate(() => save());
  } finally { await app.close(); }
  app = await launch(dir);
  try {
    const { main } = await pages(app);
    await main.waitForSelector('text=Tarefa persistente');
  } finally { await app.close(); }
});

test('desktop: captura global aparece na janela principal sem recarregar', { skip: skipAll }, async () => {
  const app = await launch(tmpData());
  try {
    const { main, cap } = await pages(app);
    await main.evaluate(() => { window.__semRecarga = true; });
    await app.evaluate(({ app: a }) => a.emit('meudia-capture'));
    await cap.waitForFunction(() => document.activeElement && document.activeElement.id === 'capq');
    await cap.fill('#capq', 'Anotada pela captura');
    await cap.press('#capq', 'Enter');
    assert.match(await cap.textContent('#capParsed'), /Adicionada/);
    await main.waitForSelector('text=Anotada pela captura');
    assert.equal(await main.evaluate(() => window.__semRecarga), true);
    // a caixa volta limpa para a próxima captura
    await cap.waitForFunction(() => document.querySelector('#capq').value === '');
  } finally { await app.close(); }
});

test('desktop: fechar a janela manda para a bandeja', { skip: skipAll }, async () => {
  const app = await launch(tmpData());
  try {
    await pages(app);
    const estado = await app.evaluate(({ BrowserWindow }) => {
      const w = BrowserWindow.getAllWindows().find((x) => !x.webContents.getURL().includes('capture=1'));
      w.close();
      return { destruida: w.isDestroyed(), visivel: w.isVisible() };
    });
    assert.deepEqual(estado, { destruida: false, visivel: false });
  } finally { await app.close(); }
});

test('desktop: só abre uma instância', { skip: skipAll }, async () => {
  const dir = tmpData();
  const app = await launch(dir);
  try {
    await pages(app);
    const code = await new Promise((resolve, reject) => {
      const child = spawn(electronBin, ['--no-sandbox', ROOT], { env: launchEnv(dir), stdio: 'ignore' });
      const t = setTimeout(() => { child.kill(); reject(new Error('a segunda instância não encerrou')); }, 20000);
      child.on('exit', (c) => { clearTimeout(t); resolve(c); });
    });
    assert.equal(code, 0);
  } finally { await app.close(); }
});

test('desktop: a janela de captura não dispara alertas nem timers', { skip: skipAll }, async () => {
  const app = await launch(tmpData());
  try {
    const { main, cap } = await pages(app);
    await main.fill('#q', 'Muito atrasada @00:01 30m');
    await main.press('#q', 'Enter');
    await main.waitForFunction(() => document.title.includes('⏰'), null, { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 2500));
    assert.equal(await cap.evaluate(() => document.title.includes('⏰')), false);
    assert.equal(await cap.evaluate(() => document.body.classList.contains('capture-only')), true);
    assert.equal(await cap.evaluate(() => document.querySelectorAll('.nc').length), 0);
    // controle: a janela principal, essa sim, mostra o cartão de atraso
    assert.ok(await main.evaluate(() => document.querySelectorAll('.nc').length) > 0);
  } finally { await app.close(); }
});
