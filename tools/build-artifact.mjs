// Pravi jedan samostalan HTML fajl (../build-web/index.html) za test sa telefona preko claude.ai
// artifact linka: JS bundle je ubačen u stranicu, a korišteni fontovi i slike likova su data: URI (stranica tamo ne
// smije učitavati svoje /assets putanje). Pokretanje iz app/:
//   npx expo export --platform web --output-dir dist && node tools/build-artifact.mjs

import fs from 'node:fs';
import path from 'node:path';

const dist = 'dist';
const jsDir = path.join(dist, '_expo/static/js/web');
let js = fs.readFileSync(path.join(jsDir, fs.readdirSync(jsDir)[0]), 'utf8');
const USED = ['Ionicons', 'Fredoka_500Medium', 'Fredoka_600SemiBold', 'Fredoka_700Bold', 'Nunito_600SemiBold', 'Nunito_700Bold', 'Nunito_800ExtraBold', 'Nunito_900Black'];

let fonts = 0;
js = js.replace(/(\w)\.exports="(\/assets\/[^"]+\.ttf)"/g, (_, v, p) => {
  const name = p.split('/').pop().split('.')[0];
  if (!USED.includes(name)) return `${v}.exports=""`;
  fonts++;
  return `${v}.exports="data:font/ttf;base64,${fs.readFileSync(path.join(dist, p)).toString('base64')}"`;
});

// slike (assets/likovi, ui, mapa, karte; *.webp) idu kao zasebni fajlovi artifacta (relativna putanja img/…).
// Ranije su bile data: URI u JS-u, pa je stranica bila 10 MB i iOS ju je zbog memorije stalno ponovo učitavao.
fs.mkdirSync('../build-web/img', { recursive: true });
let images = 0;
js = js.replace(/uri:"\/assets\/assets\/((?:likovi|ui|mapa|karte)\/[^"]+\.webp)"/g, (_, p) => {
  images++;
  const name = p.replace(/\//g, '-');
  fs.copyFileSync(path.join(dist, 'assets/assets', p), `../build-web/img/${name}`);
  return `uri:"img/${name}"`;
});

// uvodni video snimci su preveliki za data: URI → idu kao zasebni fajlovi artifacta (relativna putanja intro/…)
fs.mkdirSync('../build-web/intro', { recursive: true });
let videos = 0;
js = js.replace(/exports="\/assets\/assets\/intro\/([a-z0-9]+)\.[0-9a-f]+\.mp4"/g, (_, name) => {
  videos++;
  fs.copyFileSync(path.join('assets/intro', `${name}.mp4`), `../build-web/intro/${name}.mp4`);
  return `exports="intro/${name}.mp4"`;
});

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
  .replace('<!doctype html>', '<!DOCTYPE html>')
  .replace('<title>app</title>', '<title>Animiq — Vasketove avanture</title>')
  .replace('lang="en"', 'lang="bs"')
  .replace('<link rel="icon" href="/favicon.ico"/>', '')
  .replace(/<script src="[^"]+" defer><\/script>/, () => `<script>${js.replace(/<\/script/g, '<\\/script')}</script>`);

fs.mkdirSync('../build-web', { recursive: true });
fs.writeFileSync('../build-web/index.html', html);
console.log(`fontova: ${fonts}, slika: ${images}, videa: ${videos}, veličina: ${(html.length / 1e6).toFixed(2)} MB → ../build-web/index.html`);
