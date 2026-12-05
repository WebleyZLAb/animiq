// Pravi jedan samostalan HTML fajl (../build-web/index.html) za test sa telefona preko claude.ai
// artifact linka: JS bundle je ubačen u stranicu, a korišteni fontovi i slike likova su data: URI (stranica tamo ne
// smije učitavati svoje /assets putanje). Pokretanje iz app/:
//   npx expo export --platform web --output-dir dist && node tools/build-artifact.mjs

import fs from 'node:fs';
import path from 'node:path';

const dist = 'dist';
const jsDir = path.join(dist, '_expo/static/js/web');
let js = fs.readFileSync(path.join(jsDir, fs.readdirSync(jsDir)[0]), 'utf8');
const USED = ['Fredoka_500Medium', 'Fredoka_600SemiBold', 'Fredoka_700Bold', 'Nunito_600SemiBold', 'Nunito_700Bold', 'Nunito_800ExtraBold', 'Nunito_900Black'];

let fonts = 0;
js = js.replace(/m\.exports="(\/assets\/[^"]+\.ttf)"/g, (_, p) => {
  const name = p.split('/').pop().split('.')[0];
  if (!USED.includes(name)) return 'm.exports=""';
  fonts++;
  return `m.exports="data:font/ttf;base64,${fs.readFileSync(path.join(dist, p)).toString('base64')}"`;
});

// slike likova i UI-ja (assets/likovi, ui, mapa; *.webp) → data: URI
let images = 0;
js = js.replace(/uri:"(\/assets\/assets\/(?:likovi|ui|mapa|karte)\/[^"]+\.webp)"/g, (_, p) => {
  images++;
  return `uri:"data:image/webp;base64,${fs.readFileSync(path.join(dist, p)).toString('base64')}"`;
});

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
  .replace('<!doctype html>', '<!DOCTYPE html>')
  .replace('<title>app</title>', '<title>Animiq — Vasketove avanture</title>')
  .replace('lang="en"', 'lang="bs"')
  .replace('<link rel="icon" href="/favicon.ico"/>', '')
  .replace(/<script src="[^"]+" defer><\/script>/, () => `<script>${js.replace(/<\/script/g, '<\\/script')}</script>`);

fs.mkdirSync('../build-web', { recursive: true });
fs.writeFileSync('../build-web/index.html', html);
console.log(`fontova: ${fonts}, slika: ${images}, veličina: ${(html.length / 1e6).toFixed(2)} MB → ../build-web/index.html`);
