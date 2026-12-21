const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp } = require('./helpers');

let browser, page, ctx, errors;
before(async () => { browser = await chromium.launch(); ({ page, ctx, errors } = await openApp(browser)); });
after(async () => { await ctx.close(); await browser.close(); });

const on = (r, k) => page.evaluate(([rr, kk]) => routineOn(rr, kk), [r, k]);
const range = (from, n) => Array.from({ length: n }, (_, i) => {
  const d = new Date(from + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10);
});
async function dates(r, from, n) { const out = []; for (const k of range(from, n)) if (await on(r, k)) out.push(k); return out; }

test('rotina antiga (sem "freq") continua semanal seg–sex', async () => {
  const d = await dates({ days: [1, 2, 3, 4, 5] }, '2026-12-14', 14);
  assert.equal(d.length, 10);
  assert.ok(!d.includes('2026-12-19') && !d.includes('2026-12-20'));
});

test('a cada 15 dias', async () => {
  const d = await dates({ freq: 'days', every: 15, start: '2026-12-15', days: [] }, '2026-12-15', 120);
  assert.deepEqual(d.slice(0, 4), ['2026-12-15', '2026-12-30', '2027-01-14', '2027-01-29']);
});

test('a cada 2 semanas, seg e qua, semana começando no domingo', async () => {
  const d = await dates({ freq: 'weeks', every: 2, start: '2026-12-15', days: [1, 3] }, '2026-12-14', 40);
  assert.deepEqual(d.slice(0, 5), ['2026-12-16', '2026-12-28', '2026-12-30', '2027-01-11', '2027-01-13']);
});

test('mensal no dia 31 cai no último dia dos meses curtos', async () => {
  const d = await dates({ freq: 'months', every: 1, start: '2026-12-31', days: [] }, '2026-12-01', 160);
  assert.deepEqual(d, ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
});

test('a cada 2 meses e nunca antes da data inicial', async () => {
  const r = { freq: 'months', every: 2, start: '2026-12-10', days: [] };
  assert.deepEqual(await dates(r, '2026-11-01', 260), ['2026-12-10', '2027-02-10', '2027-04-10', '2027-06-10']);
  assert.equal(await on(r, '2026-10-10'), false);
});

test('formulário: cria rotina "a cada 15 dias" e ela aparece nos dias certos', async () => {
  const today = await page.evaluate(() => todayKey());
  await page.click('#bRot');
  await page.selectOption('#rFreq', 'days');
  assert.equal(await page.isVisible('#rDaysWrap'), false);
  assert.equal(await page.isVisible('#rEveryWrap'), true);
  await page.fill('#rTitle', 'Limpeza profunda');
  await page.fill('#rEvery', '15');
  await page.fill('#rStart', today);
  await page.click('#rotForm button.primary');
  assert.match(await page.textContent('#rotList'), /a cada 15 dias/);
  await page.evaluate(() => document.querySelector('#dRot').close());
  assert.equal(await page.evaluate(() => day(cur).tasks.some((t) => t.title === 'Limpeza profunda')), true);
  assert.equal(await page.evaluate(() => day(shift(todayKey(), 7)).tasks.some((t) => t.title === 'Limpeza profunda')), false);
  assert.equal(await page.evaluate(() => day(shift(todayKey(), 15)).tasks.some((t) => t.title === 'Limpeza profunda')), true);
});

test('semanal sem nenhum dia marcado é recusado', async () => {
  await page.click('#bRot');
  await page.selectOption('#rFreq', 'weekly');
  for (let v = 0; v < 7; v++) await page.uncheck(`#rDays input[value="${v}"]`);
  await page.fill('#rTitle', 'Sem dias');
  const antes = await page.evaluate(() => S.routines.length);
  await page.click('#rotForm button.primary');
  assert.equal(await page.evaluate(() => S.routines.length), antes);
  await page.evaluate(() => document.querySelector('#dRot').close());
  assert.deepEqual(errors, []);
});
