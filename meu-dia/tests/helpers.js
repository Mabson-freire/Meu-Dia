const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const APP_URL = pathToFileURL(path.join(__dirname, '..', 'app', 'index.html')).href;
const pkg = require('../package.json');

/** Abre o app com dados limpos. Devolve { page, ctx, errors }. */
async function openApp(browser, { width = 1000, height = 900, init, url = APP_URL, clear = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, timezoneId: 'America/Fortaleza', locale: 'pt-BR' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (init) await page.addInitScript(init);
  await page.goto(url);
  if (clear) {
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  }
  return { page, ctx, errors };
}

/** Digita na entrada rápida e confirma com Enter. */
async function quickAdd(page, text) {
  await page.fill('#q', text);
  await page.press('#q', 'Enter');
}

const css = (page, selector, prop) =>
  page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s))[p], [selector, prop]);

/** Luminância relativa de "rgb(r, g, b)" e razão de contraste WCAG entre duas cores. */
function contrast(a, b) {
  const lum = (c) => {
    const [r, g, bl] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

module.exports = { chromium, APP_URL, pkg, openApp, quickAdd, css, contrast };
