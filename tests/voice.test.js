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

test('sem fala nenhuma, espera ~10 s antes de desistir', async () => {
  const { page, ctx } = await openApp(browser, { init: MOCK });
  await page.click('#mic');
  await page.waitForTimeout(9000);
  assert.equal(await page.evaluate(() => listening), true);
  await page.waitForTimeout(1800);
  assert.equal(await page.evaluate(() => listening), false);
  await ctx.close();
});
