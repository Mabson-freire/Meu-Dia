const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { chromium, openApp, quickAdd, pkg } = require('./helpers');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

// Dados no formato da v1.9 (antes de existir "schema"): rotina sem "freq".
const LEGADO = {
  routines: [{ id: 'r1', title: 'Contagem cíclica', days: [1, 3], cat: 'estoque', est: 45, time: '10:00', prio: 'normal', remind: 10 }],
  days: { '2026-12-14': { generated: true, tasks: [{ id: 't1', title: 'Tarefa antiga', prio: 'normal', cat: 'outros', est: 0, time: '', remind: 0, n: {}, type: 'demanda', done: true, doneAt: 1, spent: 0, runningSince: null, order: 1 }] } },
  settings: { theme: 'light', v2: 1 },
};

test('migra dados antigos, preserva tudo e guarda uma cópia de segurança', async () => {
  // semeia os dados antigos antes de o app carregar (recarregar com o app aberto sobrescreveria)
  const { page, ctx, errors } = await openApp(browser, {
    clear: false,
    init: `localStorage.setItem('meudia.v1', ${JSON.stringify(JSON.stringify(LEGADO))});`,
  });
  const r = await page.evaluate(() => ({
    schema: S.schema, tema: S.settings.theme, tarefa: S.days['2026-12-14'].tasks[0].title,
    rotina: [S.routines[0].freq, S.routines[0].every, S.routines[0].title],
    salvo: JSON.parse(localStorage.getItem('meudia.v1')).schema,
    backup: localStorage.getItem('meudia.v1.backup-schema1'),
  }));
  assert.equal(r.schema, 2);
  assert.equal(r.salvo, 2);
  assert.equal(r.tema, 'light');
  assert.equal(r.tarefa, 'Tarefa antiga');
  assert.deepEqual(r.rotina, ['weekly', 1, 'Contagem cíclica']);
  assert.deepEqual(JSON.parse(r.backup), LEGADO);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('dados novos já nascem no schema atual', async () => {
  const { page, ctx } = await openApp(browser);
  await quickAdd(page, 'Qualquer coisa');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('meudia.v1')).schema);
  assert.equal(s, await page.evaluate(() => DATA_SCHEMA));
  assert.equal(await page.evaluate(() => localStorage.getItem('meudia.v1.backup-schema1')), null);
  await ctx.close();
});

test('exportar inclui versão do app e schema; importar restaura', async () => {
  const { page, ctx, errors } = await openApp(browser);
  await quickAdd(page, 'Tarefa para backup');
  await page.click('#bSet');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bExp')]);
  assert.match(download.suggestedFilename(), /^meu-dia-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const arquivo = await download.path();
  const dados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  assert.equal(dados.app, pkg.version);
  assert.equal(dados.schema, 2);
  assert.ok(dados.exportedAt);

  await page.evaluate(() => { S = normS({ routines: [], days: {}, settings: {} }); save(); render(); });
  page.on('dialog', (d) => d.accept());
  await page.setInputFiles('#fImp', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(dados)) });
  await page.waitForFunction(() => day(cur).tasks.length === 1);
  assert.equal(await page.evaluate(() => day(cur).tasks[0].title), 'Tarefa para backup');
  assert.equal(await page.evaluate(() => 'app' in S || 'exportedAt' in S), false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('recusa backup de uma versão mais nova e não altera os dados atuais', async () => {
  const { page, ctx } = await openApp(browser);
  await quickAdd(page, 'Dado atual');
  const futuro = { schema: 99, routines: [], days: {}, settings: {} };
  page.on('dialog', (d) => d.accept());
  await page.click('#bSet');
  await page.setInputFiles('#fImp', { name: 'novo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(futuro)) });
  await page.waitForTimeout(300);
  assert.match(await page.textContent('#toast'), /versão mais nova/);
  assert.equal(await page.evaluate(() => day(cur).tasks[0].title), 'Dado atual');
  await ctx.close();
});

test('arquivo inválido não quebra nada', async () => {
  const { page, ctx } = await openApp(browser);
  await quickAdd(page, 'Dado atual');
  await page.click('#bSet');
  await page.setInputFiles('#fImp', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('isso não é json') });
  await page.waitForTimeout(300);
  assert.match(await page.textContent('#toast'), /inválido/);
  assert.equal(await page.evaluate(() => day(cur).tasks[0].title), 'Dado atual');
  await ctx.close();
});
