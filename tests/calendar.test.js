const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp, quickAdd } = require('./helpers');

let browser, page, ctx, errors;
before(async () => {
  browser = await chromium.launch();
  ({ page, ctx, errors } = await openApp(browser));
  await quickAdd(page, 'Tarefa de hoje');
  await quickAdd(page, 'Reunião amanhã às 10:00');
  await quickAdd(page, 'Pedido em 3 dias');
  await quickAdd(page, 'Outro pedido em 3 dias');
  await page.evaluate(() => { S.routines.push({ id: 'r1', title: 'Abrir turno', days: [0, 1, 2, 3, 4, 5, 6], freq: 'weekly', cat: 'outros', est: 15, time: '07:00', prio: 'normal' }); save(); });
});
after(async () => { await ctx.close(); await browser.close(); });

const cellKeys = () => page.evaluate(() => [...document.querySelectorAll('.cal-cell')].filter((c) => c.querySelector('.dt')).map((c) => c.dataset.k));

test('clicar na data abre o calendário do mês com hoje destacado', async () => {
  await page.click('#dlabel');
  assert.equal(await page.evaluate(() => document.querySelector('#dCal').open), true);
  assert.equal(await page.locator('.cal-cell.today').count(), 1);
  assert.match(await page.textContent('#calTitle'), /^[A-ZÇ]{3} \d{4}$/);
});

test('mostra pontos nos dias com tarefas e lista abaixo', async () => {
  const [hoje, amanha, d3] = await page.evaluate(() => [todayKey(), shift(todayKey(), 1), shift(todayKey(), 3)]);
  const marcados = await cellKeys();
  for (const k of [hoje, amanha, d3]) assert.ok(marcados.includes(k), `falta ponto em ${k}`);
  assert.ok(await page.locator('.cal-day').count() >= 3);
});

test('rotinas ficam ocultas até ligar "Mostrar rotinas"', async () => {
  const antes = (await cellKeys()).length;
  await page.check('#calRot');
  const depois = (await cellKeys()).length;
  assert.ok(depois > antes);
  await page.uncheck('#calRot');
});

test('clicar em um dia mostra só as tarefas dele', async () => {
  const d3 = await page.evaluate(() => shift(todayKey(), 3));
  // se o dia +3 cair no mês seguinte, avança o calendário
  const visivel = await page.locator(`.cal-cell[data-k="${d3}"]`).count();
  if (!visivel) await page.click('#calNext');
  await page.click(`.cal-cell[data-k="${d3}"]`);
  assert.equal(await page.locator('.cal-day').count(), 1);
  assert.equal(await page.locator('.cal-item').count(), 2);
});

test('abrir o calendário não cria dias nem altera os dados', async () => {
  const antes = await page.evaluate(() => JSON.stringify(S));
  await page.click('#calToday');
  await page.click('#calNext');
  await page.click('#calPrev');
  await page.check('#calRot');
  await page.uncheck('#calRot');
  assert.equal(await page.evaluate(() => JSON.stringify(S)), antes);
});

test('"Abrir dia" navega até o dia e fecha o calendário', async () => {
  const amanha = await page.evaluate(() => shift(todayKey(), 1));
  await page.click('#calToday');
  if (!(await page.locator(`.cal-cell[data-k="${amanha}"]`).count())) await page.click('#calNext');
  await page.click(`.cal-cell[data-k="${amanha}"]`);
  await page.click('[data-open]');
  assert.equal(await page.evaluate(() => cur), amanha);
  assert.equal(await page.evaluate(() => document.querySelector('#dCal').open), false);
  assert.deepEqual(errors, []);
});
