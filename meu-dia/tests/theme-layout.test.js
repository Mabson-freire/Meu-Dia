const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp, css, contrast } = require('./helpers');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

const theme = (page) => page.evaluate(() => document.body.dataset.theme);

test('tema: prévia imediata, volta ao fechar sem salvar, grava ao salvar', async () => {
  const { page, ctx, errors } = await openApp(browser);
  assert.equal(await theme(page), 'dark');
  await page.click('#bSet');
  await page.selectOption('#sTheme', 'light');
  assert.equal(await theme(page), 'light');
  await page.selectOption('#sTheme', 'dark');
  assert.equal(await theme(page), 'dark');
  await page.selectOption('#sTheme', 'light');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);   // o evento "close" do diálogo é assíncrono
  assert.equal(await theme(page), 'dark');
  await page.click('#bSet');
  await page.selectOption('#sTheme', 'light');
  await page.click('#sSave');
  assert.equal(await theme(page), 'light');
  await page.reload();
  assert.equal(await theme(page), 'light');
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const tema of ['dark', 'light']) {
  for (const [w, nome] of [[1000, 'desktop'], [390, 'celular']]) {
    test(`campo da tarefa legível e sem passar por baixo do microfone (${tema}, ${nome})`, async () => {
      const { page, ctx } = await openApp(browser, { width: w });
      await page.evaluate((t) => { document.body.dataset.theme = t; }, tema);
      await page.fill('#q', 'Separar material de instalação e conferir todas as notas fiscais pendentes amanhã às 10:00');
      const texto = await css(page, '#qhl', 'color');
      const fundo = await css(page, '.qwrap', 'backgroundColor');
      assert.ok(contrast(texto, fundo) >= 4.5, `contraste baixo: ${texto} sobre ${fundo}`);
      const box = (s) => page.evaluate((x) => { const r = document.querySelector(x).getBoundingClientRect(); return r; }, s);
      const [hl, q, mic] = [await box('#qhl'), await box('#q'), await box('#mic')];
      assert.ok(hl.right <= mic.left + 0.5, 'texto destacado invade o microfone');
      assert.ok(q.right <= mic.left + 0.5, 'campo de digitação invade o microfone');
      await ctx.close();
    });
  }
}

test('detalhamento no tema escuro também é legível', async () => {
  const { page, ctx } = await openApp(browser);
  await page.click('#newDetailToggle');
  const c = contrast(await css(page, '#newDetail', 'color'), await css(page, '#newDetail', 'backgroundColor'));
  assert.ok(c >= 4.5, 'contraste baixo no detalhamento: ' + c);
  await ctx.close();
});
