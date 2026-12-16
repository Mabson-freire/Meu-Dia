const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium, openApp, quickAdd, pkg } = require('./helpers');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

test('abre sem erros e mostra a versão do package.json', async () => {
  const { page, errors, ctx } = await openApp(browser);
  assert.equal(await page.title(), 'Meu Dia');
  assert.equal(await page.evaluate(() => APP_VERSION), pkg.version);
  assert.equal(await page.textContent('#appVer'), 'v' + pkg.version);
  assert.equal(await page.evaluate(() => document.querySelector('.logo').naturalWidth > 0), true);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('00-version.js está sincronizado com o package.json', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app', 'js', '00-version.js'), 'utf8');
  assert.match(src, new RegExp(`APP_VERSION='${pkg.version.replace(/\./g, '\\.')}'`));
});

test('cria, conclui e exclui tarefas', async () => {
  const { page, errors, ctx } = await openApp(browser);
  await quickAdd(page, 'Conferir recebimento 30m');
  await quickAdd(page, '! Atender fornecedor');
  assert.deepEqual(await page.evaluate(() => day(cur).tasks.map((t) => [t.title, t.prio, t.est])),
    [['Conferir recebimento', 'normal', 30], ['Atender fornecedor', 'urgent', 0]]);
  await page.locator('[data-act=done]').first().click();
  assert.equal(await page.evaluate(() => day(cur).tasks.filter((t) => t.done).length), 1);
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-act=del]').first().click();
  assert.equal(await page.evaluate(() => day(cur).tasks.length), 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('os dados persistem depois de recarregar', async () => {
  const { page, ctx } = await openApp(browser);
  await quickAdd(page, 'Tarefa que persiste');
  await page.reload();
  assert.deepEqual(await page.evaluate(() => day(cur).tasks.map((t) => t.title)), ['Tarefa que persiste']);
  await ctx.close();
});
