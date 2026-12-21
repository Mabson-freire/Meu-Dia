const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp } = require('./helpers');

// Reconhecimento de voz simulado: permite controlar fala, fim espontâneo e parada.
const MOCK = `
window.__recs=[];
class MockSR{
  constructor(){this.continuous=false;window.__recs.push(this)}
  start(){this.on=true;setTimeout(()=>this.onstart&&this.onstart(),10)}
  stop(){if(!this.on)return;this.on=false;setTimeout(()=>this.onend&&this.onend(),10)}
  abort(){this.stop()}
  say(parts){this.onresult&&this.onresult({results:parts.map(t=>[{transcript:t}])})}
}
window.SpeechRecognition=MockSR;window.webkitSpeechRecognition=MockSR;
navigator.mediaDevices.getUserMedia=async()=>({getAudioTracks:()=>[{stop(){}}]});
`;

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

test('continua ouvindo nas pausas, junta os trechos e encerra após o silêncio', async () => {
  const { page, ctx, errors } = await openApp(browser, { init: MOCK });
  const listening = () => page.evaluate(() => listening);
  await page.click('#mic');
  await page.waitForTimeout(100);
  assert.equal(await listening(), true);

  await page.evaluate(() => __recs.at(-1).say(['ligar para o fornecedor']));
  await page.waitForTimeout(3000);                       // pausa no meio da frase
  assert.equal(await listening(), true, 'encerrou cedo demais');

  // o navegador encerra sozinho: o app reinicia e guarda o que já foi dito
  await page.evaluate(() => { const r = __recs.at(-1); r.on = false; r.onend(); });
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => __recs.length), 2);
  assert.equal(await listening(), true);
  await page.evaluate(() => __recs.at(-1).say(['amanhã de manhã']));
  assert.equal(await page.inputValue('#q'), 'Ligar para o fornecedor amanhã de manhã');

  await page.waitForTimeout(5000);
  assert.equal(await listening(), true, 'deveria esperar ~6 s de silêncio');
  await page.waitForTimeout(1800);
  assert.equal(await listening(), false, 'deveria encerrar após o silêncio');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('toque no microfone para de ouvir na hora', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.click('#mic');
  await page.waitForTimeout(100);
  await page.click('#mic');
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => listening), false);
  assert.equal(await page.evaluate(() => __recs.length), 1, 'não deveria reiniciar depois de parar');
  await ctx.close();
});

test('desliga na hora mesmo que o navegador nunca avise o fim (microfone "preso")', async () => {
  // reconhecimento defeituoso: stop()/abort() não fazem nada e onend nunca dispara
  const preso = MOCK.replace('stop(){if(!this.on)return;this.on=false;setTimeout(()=>this.onend&&this.onend(),10)}', 'stop(){}');
  const { page, ctx } = await openApp(browser, { init: preso });
  await page.click('#mic');
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => listening), true);
  await page.click('#mic');
  assert.equal(await page.evaluate(() => listening), false, 'a interface deveria desligar imediatamente');
  assert.equal(await page.evaluate(() => document.querySelector('#mic').classList.contains('on')), false);
  assert.equal(await page.evaluate(() => rec), null);
  await ctx.close();
});

test('Esc desliga o microfone', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.click('#mic');
  await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => listening), false);
  await ctx.close();
});

test('dois cliques rápidos não deixam um microfone ligado escondido', async () => {
  // abrir o microfone demora (permissão): o segundo clique cancela a abertura
  const lento = MOCK + `
    window.__tracksOpen=0;
    navigator.mediaDevices.getUserMedia=()=>new Promise(r=>setTimeout(()=>{window.__tracksOpen++;r({getTracks(){return [{stop(){window.__tracksOpen--}}]},getAudioTracks:()=>[{stop(){window.__tracksOpen--}}]})},400));`;
  const { page, ctx } = await openApp(browser, { init: lento });
  await page.evaluate(() => { S.settings.micId = 'abc'; });
  await page.click('#mic');
  await page.waitForTimeout(100);
  await page.click('#mic');                 // cancela enquanto abre
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => listening), false);
  assert.equal(await page.evaluate(() => __recs.length), 0, 'não deveria ter iniciado o reconhecimento');
  assert.equal(await page.evaluate(() => __tracksOpen), 0, 'a trilha do microfone deveria ter sido liberada');
  await ctx.close();
});

test('evento atrasado de uma sessão antiga não religa o microfone', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.click('#mic'); await page.waitForTimeout(100);
  await page.evaluate(() => { window.__velho = __recs[0]; });
  await page.click('#mic'); await page.waitForTimeout(100);        // desliga
  await page.click('#mic'); await page.waitForTimeout(100);        // liga de novo (sessão nova)
  const antes = await page.evaluate(() => __recs.length);
  await page.evaluate(() => { if (__velho.onend) __velho.onend(); });   // fim atrasado da sessão antiga
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => __recs.length), antes, 'não pode criar outro reconhecimento');
  assert.equal(await page.evaluate(() => listening), true);
  await page.click('#mic'); await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => listening), false);
  await ctx.close();
});

test('adicionar a tarefa com o microfone ligado desliga o microfone', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.click('#mic'); await page.waitForTimeout(100);
  await page.evaluate(() => __recs.at(-1).say(['conferir recebimento']));
  await page.press('#q', 'Enter');
  assert.equal(await page.evaluate(() => listening), false);
  assert.deepEqual(await page.evaluate(() => day(cur).tasks.map((t) => t.title)), ['Conferir recebimento']);
  await ctx.close();
});

test('sem fala nenhuma, espera ~10 s antes de desistir', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.click('#mic');
  await page.waitForTimeout(9000);
  assert.equal(await page.evaluate(() => listening), true);
  await page.waitForTimeout(1800);
  assert.equal(await page.evaluate(() => listening), false);
  await ctx.close();
});
