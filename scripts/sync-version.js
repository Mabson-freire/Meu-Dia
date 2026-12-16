#!/usr/bin/env node
// Copia a versão do package.json para app/js/00-version.js.
// Fluxo de release: `npm version minor` (ou patch/major) -> `npm run version:sync` -> commit/tag.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { version } = require(path.join(root, 'package.json'));
const file = path.join(root, 'app', 'js', '00-version.js');
const src = fs.readFileSync(file, 'utf8');
const out = src.replace(/const APP_VERSION='[^']*';/, `const APP_VERSION='${version}';`);
if (out === src && !src.includes(`'${version}'`)) {
  console.error('Não encontrei APP_VERSION em 00-version.js');
  process.exit(1);
}
fs.writeFileSync(file, out);
console.log('APP_VERSION =', version);
