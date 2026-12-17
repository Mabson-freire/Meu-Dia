const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp, quickAdd } = require('./helpers');
const { createServer } = require('../scripts/serve');

// Notification simulada (para páginas abertas por file://, sem service worker)
const MOCK = `
window.__notes=[];
class FakeNotification{
  constructor(title,opts){this.title=title;this.tag=opts&&opts.tag;this.data=opts&&opts.data;this.closed=false;window.__notes.push(this)}
  close(){this.closed=true;this.onclose&&this.onclose()}
  static requestPermission(cb){cb&&cb('granted');return Promise.resolve('granted')}
}
FakeNotification.permission='granted';
window.Notification=FakeNotification;
`;

let browser, server, base;
before(async () => {
  browser = await chromium.launch();
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
});
after(async () => { await browser.close(); server.close(); });

// tarefa marcada para 00:00 = sempre "atrasada" (exceto no primeiro minuto do dia)
async function addLate(page, title) {
  return page.evaluate((t) => { const x = mk({ title: t, time: '00:00' }); day(todayKey()).tasks.push(x); save(); render(); return x.id; }, title);
}
const cards = (page) => page.locator('#nt .nc').count();

test('aviso de atraso some da tela e do sistema quando a tarefa é concluída', async () => {
  const { page, ctx, errors } = await openApp(browser, { init: MOCK });
  await page.evaluate(() => { S.settings.sys = true; save(); });
  const id = await addLate(page, 'Conferir doca');
  await page.evaluate(() => checkNotifs());
  await page.waitForTimeout(100);
  assert.equal(await cards(page), 1);
  assert.equal(await page.evaluate(() => __notes.length), 1);
  assert.equal(await page.evaluate(() => __notes[0].closed), false);

  await page.locator(`.chk[data-act=done][data-id="${id}"]`).click();
  await page.waitForTimeout(100);
  assert.equal(await cards(page), 0, 'o cartão na tela deveria sumir');
  assert.equal(await page.evaluate(() => __notes[0].closed), true, 'a notificação do sistema deveria fechar');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('aviso também some ao excluir ou ao adiar a tarefa', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.evaluate(() => { S.settings.sys = true; save(); });
  const a = await addLate(page, 'Tarefa A');
  const b = await addLate(page, 'Tarefa B');
  await page.evaluate(() => checkNotifs());
  await page.waitForTimeout(100);
  assert.equal(await cards(page), 2);
  assert.equal(await page.evaluate(() => __notes.length), 2);

  // excluir A
  page.once('dialog', (d) => d.accept());
  await page.locator(`[data-act=del][data-id="${a}"]`).click();
  await page.waitForTimeout(100);
  assert.equal(await cards(page), 1);

  // adiar B para outro dia
  await page.evaluate((id) => {
    const f = findTask(id), D = day(f.k); D.tasks = D.tasks.filter((t) => t.id !== id);
    day(shift(todayKey(), 2)).tasks.push(f.t); save(); render();
  }, b);
  await page.waitForTimeout(100);
  assert.equal(await cards(page), 0);
  assert.equal(await page.evaluate(() => __notes.every((n) => n.closed)), true);
  await ctx.close();
});

test('resumo de várias tarefas só some quando todas estiverem resolvidas', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.evaluate(() => { S.settings.sys = true; save(); });
  const ids = [];
  for (const n of ['T1', 'T2', 'T3', 'T4']) ids.push(await addLate(page, n));
  await page.evaluate(() => checkNotifs());
  await page.waitForTimeout(100);
  assert.equal(await cards(page), 1, 'mais de 3 viram um cartão-resumo');
  for (const id of ids.slice(0, 3)) await page.locator(`.chk[data-act=done][data-id="${id}"]`).click();
  assert.equal(await cards(page), 1, 'ainda falta uma');
  await page.locator(`.chk[data-act=done][data-id="${ids[3]}"]`).click();
  await page.waitForTimeout(100);
  assert.equal(await cards(page), 0);
  assert.equal(await page.evaluate(() => __notes.every((n) => n.closed)), true);
  await ctx.close();
});

test('tempo estourado continua enquanto a tarefa roda e some ao concluir', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.evaluate(() => { S.settings.sys = true; save(); });
  const id = await page.evaluate(() => {
    const x = mk({ title: 'Inventário', est: 1 }); x.runningSince = Date.now() - 5 * 60000; day(todayKey()).tasks.push(x); save(); render(); checkNotifs(); return x.id;
  });
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#nt .nc.k-over').count(), 1);
  await page.evaluate(() => sweepNotifs());
  assert.equal(await page.locator('#nt .nc.k-over').count(), 1, 'rodando e estourada: o aviso deve continuar');
  await page.locator(`.chk[data-act=done][data-id="${id}"]`).first().click();
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#nt .nc.k-over').count(), 0);
  await ctx.close();
});

test('com service worker (http): a notificação do sistema é fechada ao concluir', async () => {
  const { page, ctx, errors } = await openApp(browser, { url: base });
  await ctx.grantPermissions(['notifications'], { origin: base });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; S.settings.sys = true; save(); await registerNotifWorker(); });
  const id = await addLate(page, 'Com service worker');
  await page.evaluate(() => checkNotifs());
  const count = () => page.evaluate(async () => (await notifRegistration.getNotifications()).length);
  await page.waitForFunction(async () => (await notifRegistration.getNotifications()).length === 1, null, { timeout: 5000 });
  await page.locator(`.chk[data-act=done][data-id="${id}"]`).click();
  await page.waitForFunction(async () => (await notifRegistration.getNotifications()).length === 0, null, { timeout: 5000 });
  assert.equal(await count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});
