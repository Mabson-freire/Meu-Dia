const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp, quickAdd } = require('./helpers');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

const titles = (page, k) => page.evaluate((kk) => day(kk || cur).tasks.map((t) => t.title), k);

test('adiar: escolhe quais tarefas vão e para qual dia', async () => {
  const { page, ctx, errors } = await openApp(browser);
  for (const t of ['Tarefa A', 'Tarefa B', 'Tarefa C', 'Tarefa D']) await quickAdd(page, t);
  await page.evaluate(() => { document.querySelector('details[data-k=review]').open = true; });
  assert.match(await page.textContent('[data-act=carry]'), /4 pendentes/);
  await page.click('[data-act=carry]');
  assert.equal(await page.locator('#cList input:checked').count(), 4);
  await page.click('#cNone');
  assert.equal(await page.evaluate(() => document.querySelector('#cGo').disabled), true);
  await page.locator('#cList label').nth(0).click();
  await page.locator('#cList label').nth(2).click();
  const destino = await page.evaluate(() => shift(todayKey(), 3));
  await page.fill('#cDate', destino);
  await page.click('#cGo');
  assert.deepEqual(await titles(page), ['Tarefa B', 'Tarefa D']);
  assert.deepEqual(await titles(page, destino), ['Tarefa A', 'Tarefa C']);
  assert.equal(await page.evaluate((d) => day(d).tasks[0].type, destino), 'planejada');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('detalhamento: adicionar, editar, cancelar e apagar em tarefa já criada', async () => {
  const { page, ctx, errors } = await openApp(browser);
  await quickAdd(page, 'Com detalhe');
  await quickAdd(page, 'Sem detalhe');
  await page.evaluate(() => { day(cur).tasks[0].detail = 'Original'; save(); render(); });
  const botoes = await page.evaluate(() => [...document.querySelectorAll('[data-act=detail]')].map((b) => b.textContent.trim()));
  assert.deepEqual(botoes, ['✎ detalhe', '＋ detalhe']);

  await page.locator('[data-act=detail]').first().click();
  assert.equal(await page.inputValue('[data-detail-ed]'), 'Original');
  await page.fill('[data-detail-ed]', 'Linha 1\nLinha 2');
  await page.waitForTimeout(1300);   // o relógio da tela não pode destruir o editor aberto
  assert.equal(await page.locator('[data-detail-ed]').count(), 1);
  await page.keyboard.press('Control+Enter');
  assert.equal(await page.evaluate(() => day(cur).tasks[0].detail), 'Linha 1\nLinha 2');

  await page.locator('[data-act=detail]').first().click();
  await page.fill('[data-detail-ed]', 'NAO SALVAR');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => day(cur).tasks[0].detail), 'Linha 1\nLinha 2');

  await page.locator('[data-act=detail]').nth(1).click();
  await page.fill('[data-detail-ed]', 'Novo');
  await page.click('[data-act=detail-save]');
  assert.equal(await page.evaluate(() => day(cur).tasks[1].detail), 'Novo');

  await page.locator('[data-act=detail]').first().click();
  await page.fill('[data-detail-ed]', '');
  await page.click('[data-act=detail-save]');
  assert.equal(await page.evaluate(() => day(cur).tasks[0].detail), '');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('categorias: editar nome e cor, bloquear duplicado e persistir', async () => {
  const { page, ctx, errors } = await openApp(browser);
  await page.click('#bSet');
  await page.click('[data-cat-edit="compras"]');
  await page.fill('#catEdName', 'Compras e Cotações');
  await page.evaluate(() => { document.querySelector('#catEdColor').value = '#112233'; });
  await page.click('[data-cat-save="compras"]');
  assert.deepEqual(await page.evaluate(() => [CATS.compras.n, CATS.compras.c]), ['Compras e Cotações', '#112233']);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('#fCat option')].some((o) => o.textContent === 'Compras e Cotações')), true);

  await page.click('[data-cat-edit="compras"]');
  await page.fill('#catEdName', 'Estoque');
  await page.click('[data-cat-save="compras"]');
  assert.equal(await page.evaluate(() => CATS.compras.n), 'Compras e Cotações');
  await page.press('#catEdName', 'Escape');
  assert.equal(await page.locator('#catEdName').count(), 0);

  await page.reload();
  assert.equal(await page.evaluate(() => CATS.compras.n), 'Compras e Cotações');
  assert.deepEqual(errors, []);
  await ctx.close();
});
