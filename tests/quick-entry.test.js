const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp } = require('./helpers');

let browser, page, ctx;
before(async () => { browser = await chromium.launch(); ({ page, ctx } = await openApp(browser)); });
after(async () => { await ctx.close(); await browser.close(); });

const parse = (t) => page.evaluate((x) => { const r = parseQuick(x); return { title: r.title, time: r.time, date: r.date, prio: r.prio, est: r.est, cat: r.cat, remind: r.remind }; }, t);
const inDays = (n) => page.evaluate((k) => shift(todayKey(), k), n);

test('texto simples não gera atalhos', async () => {
  const r = await parse('Planejar a semana');
  assert.deepEqual([r.title, r.time, r.date, r.prio], ['Planejar a semana', '', '', null]);
});

test('amanhã às 10:00', async () => {
  const r = await parse('Separar material de instalação amanhã às 10:00');
  assert.deepEqual([r.title, r.time, r.date], ['Separar material de instalação', '10:00', await inDays(1)]);
});

test('urgente, duração e categoria', async () => {
  const r = await parse('! Conferir estoque 1h30 #estoque');
  assert.equal(r.prio, 'urgent');
  assert.equal(r.est, 90);
  assert.equal(r.cat, 'estoque');
  assert.equal(r.title, 'Conferir estoque');
});

test('período do dia: manhã 10:00, tarde 15:00, noite 18:00', async () => {
  const m = await parse('Ligar fornecedor amanhã de manhã');
  assert.deepEqual([m.title, m.time, m.date], ['Ligar fornecedor', '10:00', await inDays(1)]);
  assert.equal((await parse('Reunião à tarde')).time, '15:00');
  assert.equal((await parse('Fechar caixa hoje à noite')).time, '18:00');
  assert.equal((await parse('Revisar pedido de tarde 30m')).time, '15:00');
  assert.equal((await parse('Visita pela manhã')).time, '10:00');
});

test('horários explícitos ganham do período', async () => {
  assert.equal((await parse('Enviar relatório às 3 da tarde')).time, '15:00');
  assert.equal((await parse('Almoço meio-dia')).time, '12:00');
  assert.equal((await parse('Entrega @14:30')).time, '14:30');
});

test('datas relativas', async () => {
  assert.equal((await parse('Pedido em 3 dias')).date, await inDays(3));
  assert.equal((await parse('Pedido depois de amanhã')).date, await inDays(2));
  assert.equal((await parse('Pedido hoje')).date, await inDays(0));
});

test('aviso antes do horário', async () => {
  const r = await parse('Reunião amanhã às 9:00 avisar 15 min antes');
  assert.equal(r.remind, 15);
  assert.equal(r.time, '09:00');
});
