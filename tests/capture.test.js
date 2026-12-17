const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp, quickAdd } = require('./helpers');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

const isOpen = (page) => page.evaluate(() => document.querySelector('#dCap').open);

test('Ctrl+Espaço abre a captura rápida com o cursor no campo', async () => {
  const { page, ctx, errors } = await openApp(browser);
  assert.equal(await isOpen(page), false);
  await page.keyboard.press('Control+Space');
  assert.equal(await isOpen(page), true);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'capq');
  await page.keyboard.press('Escape');
  assert.equal(await isOpen(page), false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('funciona mesmo digitando em outro campo e com outra janela do app aberta', async () => {
  const { page, ctx } = await openApp(browser);
  await page.click('#q');
  await page.keyboard.type('texto pela metade');
  await page.keyboard.press('Control+Space');
  assert.equal(await isOpen(page), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.inputValue('#q'), 'texto pela metade', 'o que estava sendo digitado não pode se perder');
  await page.click('#bSet');
  await page.keyboard.press('Control+Space');
  assert.equal(await isOpen(page), true, 'deve abrir por cima das configurações');
  await ctx.close();
});

test('Enter adiciona a tarefa para hoje com os atalhos reconhecidos e fecha', async () => {
  const { page, ctx, errors } = await openApp(browser);
  await page.keyboard.press('Control+Space');
  await page.keyboard.type('! Ligar para o fornecedor 30m @15:00');
  assert.match(await page.textContent('#capParsed'), /Urgente/);
  assert.match(await page.textContent('#capParsed'), /15:00/);
  await page.keyboard.press('Enter');
  assert.equal(await isOpen(page), false);
  const t = await page.evaluate(() => day(todayKey()).tasks.map((x) => [x.title, x.prio, x.est, x.time, x.type]));
  assert.deepEqual(t, [['Ligar para o fornecedor', 'urgent', 30, '15:00', 'demanda']]);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('adiciona em hoje sem tirar você do dia que está olhando; data futura vira planejada', async () => {
  const { page, ctx } = await openApp(browser);
  await page.click('#next');
  const visto = await page.evaluate(() => cur);
  await page.keyboard.press('Control+Space');
  await page.keyboard.type('Separar material amanhã às 10:00');
  await page.keyboard.press('Enter');
  const r = await page.evaluate(() => {
    const amanha = shift(todayKey(), 1);
    return { cur, amanha, tarefas: day(amanha).tasks.map((x) => [x.title, x.time, x.type]) };
  });
  assert.equal(r.cur, visto);
  assert.deepEqual(r.tarefas, [['Separar material', '10:00', 'planejada']]);
  await page.keyboard.press('Control+Space');
  await page.keyboard.type('Tarefa simples');
  await page.click('#capGo');
  assert.deepEqual(await page.evaluate(() => day(todayKey()).tasks.map((x) => x.title)), ['Tarefa simples']);
  await ctx.close();
});

test('vazio não adiciona nada e Esc cancela', async () => {
  const { page, ctx } = await openApp(browser);
  await page.keyboard.press('Control+Space');
  await page.keyboard.press('Enter');
  assert.equal(await isOpen(page), true, 'Enter vazio não fecha nem cria');
  await page.keyboard.type('Não deve salvar');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => day(todayKey()).tasks.length), 0);
  // ao reabrir, o campo vem limpo
  await page.keyboard.press('Control+Space');
  assert.equal(await page.inputValue('#capq'), '');
  await ctx.close();
});

test('legível nos dois temas e cabe no celular', async () => {
  const { contrast, css } = require('./helpers');
  for (const tema of ['dark', 'light']) {
    const { page, ctx } = await openApp(browser, { width: 390 });
    await page.evaluate((t) => { document.body.dataset.theme = t; }, tema);
    await page.keyboard.press('Control+Space');
    await page.keyboard.type('Texto de teste');
    const c = contrast(await css(page, '#capq', 'color'), await css(page, '#capq', 'backgroundColor'));
    assert.ok(c >= 4.5, `${tema}: contraste ${c}`);
    const box = await page.evaluate(() => { const r = document.querySelector('#dCap').getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
    assert.ok(box[0] >= 0 && box[1] <= box[2], 'a caixa passa da largura da tela');
    await ctx.close();
  }
});
