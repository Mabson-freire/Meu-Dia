const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, openApp } = require('./helpers');
const { createServer } = require('../scripts/serve');

let browser, server, base;
before(async () => {
  browser = await chromium.launch();
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
});
after(async () => { await browser.close(); server.close(); });

test('servido por http: sem erros, manifesto válido e instalável', async () => {
  const { page, ctx, errors } = await openApp(browser, { url: base });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Page.enable');
  const m = await cdp.send('Page.getAppManifest');
  assert.deepEqual(m.errors, []);
  const manifest = JSON.parse(m.data);
  assert.equal(manifest.name, 'Meu Dia');
  assert.ok(manifest.icons.length >= 2);
  const inst = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(inst.installabilityErrors, []);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('service worker registra e todos os ícones existem', async () => {
  const { page, ctx } = await openApp(browser, { url: base });
  const ok = await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active);
  assert.equal(ok, true);
  for (const f of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/favicon.ico', 'icons/apple-touch-icon.png', 'icons/icon.svg', 'manifest.webmanifest', 'sw.js']) {
    const r = await page.request.get(base + f);
    assert.equal(r.status(), 200, f);
  }
  await ctx.close();
});
