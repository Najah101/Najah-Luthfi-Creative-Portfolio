// Writes the nav mark's first frame into index.html as a static SVG.
//
//   npm run media:nav-mark      (after replacing resources/NL Logo Hover Animation.json)
//
// The Lottie player is a third of the JS, so nav.js loads it after the page
// (PLAN.md 10.5). Until then the logo is this frame. It is drawn by the same
// player (lottie_light, in the installed Chrome) from the same JSON, so the
// swap to the live animation is invisible. Lottie's generated ids are renamed
// so the static copy can never collide with the player's own.

import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = resolve(import.meta.dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PLAYER = resolve(ROOT, 'node_modules/lottie-web/build/player/lottie_light.js');
const ANIMATION = resolve(ROOT, 'resources/NL Logo Hover Animation.json');
const HTML = resolve(ROOT, 'index.html');
const START = '<!-- nav-mark-frame:start (npm run media:nav-mark) -->';
const END = '<!-- nav-mark-frame:end -->';

const html = await readFile(HTML, 'utf8');
const from = html.indexOf(START);
const to = html.indexOf(END);
if (from < 0 || to < from) throw new Error(`index.html needs the ${START} … ${END} markers inside .nav-mark-art`);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
let svg;
try {
  const page = await browser.newPage();
  await page.setContent('<div id="art" style="width:400px;height:72px"></div>');
  await page.addScriptTag({ path: PLAYER });
  const data = JSON.parse(await readFile(ANIMATION, 'utf8'));
  // The same options as nav.js initMark(), so the markup matches what it draws
  svg = await page.evaluate((animationData) => new Promise((done) => {
    const anim = window.lottie.loadAnimation({
      container: document.getElementById('art'),
      renderer: 'svg',
      loop: false,
      autoplay: false,
      animationData,
      rendererSettings: { preserveAspectRatio: 'xMinYMid meet' },
    });
    const read = () => done(document.getElementById('art').innerHTML);
    if (anim.isLoaded) read(); else anim.addEventListener('DOMLoaded', read);
  }), data);
} finally {
  await browser.close();
}

svg = svg.replace(/__lottie_element_(\d+)/g, 'nav-mark-static-$1');
const indent = html.slice(html.lastIndexOf('\n', from) + 1, from);
const next = `${html.slice(0, from + START.length)}\n${indent}${svg}\n${indent}${html.slice(to)}`;
await writeFile(HTML, next);
console.log(`index.html: nav mark frame written (${svg.length} chars)`);
