// Scroll-smoothness trace (PLAN.md Phase 10.1, repeated in 10.13).
//
//   npm run build && npm run preview      (in another terminal; port 4173)
//   npm run perf:trace                    (rates 1 and 6, cold cache each)
//   npm run perf:trace -- --rates 6 --trace   (also writes a DevTools trace; slower frames)
//   npm run perf:trace -- --rates 1 --layers  (compositor layer count + memory at fixed points)
//
// Drives the installed Chrome headful: headless Chrome draws without the GPU, so
// its frame times mean nothing for this site (the 2026-10-04 LEARNED). Every run
// takes the same path: real wheel notches (deltaY 100, the Windows notch) at a
// fixed rate through Lenis and About's stepper, with All Works and All Stills
// opened and closed on the way. A requestAnimationFrame recorder in the page
// labels each frame by section from the live `scrollMarks` positions.
//
// Output in the gitignored perf/: <stamp>-x<rate>.json (raw trace, opens in
// DevTools → Performance), <stamp>-frames-x<rate>.json, and <stamp>-summary.md.
// --layers pauses at fixed points for a LayerTree snapshot, which itself costs
// frames, so its frame table is not comparable with a plain run.

import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const VIEWPORT = { width: 1920, height: 1080, deviceScaleFactor: 1 };
const NOTCH_PX = 100;
const NOTCH_GAP_MS = 60;            // ~16 notches/s: a brisk but ordinary wheel
const OVERLAY_NOTCHES = 12;
const CURTAIN_TIMEOUT_MS = 30000;
const RUN_LIMIT_MS = 8 * 60 * 1000; // a 6× run that never reaches the end stops here
const END_IDLE_MS = 2500;           // scroll unchanged this long at the bottom = done

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const URL_ = arg('url', 'http://localhost:4173');
const RATES = arg('rates', '1,6').split(',').map(Number);
const WRITE_TRACE = args.includes('--trace'); // tracing itself slows frames, so the tables come from runs without it
const LAYERS = args.includes('--layers');
// Where --layers snapshots after the hero: [label, scroll position from the marks]
const LAYER_POINTS = [
  ['Works at rest', (m) => m['hero:works']],
  ['Contact pan', (m) => (m['contact:contact'] + m['contact:contact-form-hold']) / 2],
  ['About scene 1', (m) => m['about:about-scene-1']],
  ['About skills', (m) => m['about:about-skills']],
];
const OUT = resolve(import.meta.dirname, '..', 'perf');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Runs in the page before any site code, so the first scrollMarks are caught
function recorder() {
  const p = window.__perf = { marks: {}, frames: [], longTasks: [], overlay: null, recording: false };
  addEventListener('scrollMarks', (e) => {
    for (const m of e.detail.marks) p.marks[`${e.detail.owner}:${m.id}`] = m.y;
  });
  addEventListener('viewAllStateChange', (e) => { p.overlay = e.detail.isOpen ? `view-all-${e.detail.id}` : null; });
  addEventListener('detailStateChange', (e) => { p.overlay = e.detail.isOpen ? `detail-${e.detail.id}` : null; });
  // scrollY is read in a task after the frame, not in the rAF callback: reading it
  // there forces a style recalc whenever the site has written styles earlier in the
  // frame, and the recorder alone cost ~1.5 s of forced recalcs per 6× run. The
  // position is one frame stale, which only matters for a frame on a section edge.
  let last = 0, y = 0;
  const readScroll = () => { y = Math.round(scrollY); };
  const tick = (t) => {
    if (p.recording && last) p.frames.push([Math.round(t), +(t - last).toFixed(2), y, p.overlay]);
    last = t;
    setTimeout(readScroll, 0);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  new PerformanceObserver((list) => {
    if (!p.recording) return;
    for (const e of list.getEntries()) p.longTasks.push([Math.round(e.startTime), Math.round(e.duration), Math.round(scrollY), p.overlay]);
  }).observe({ type: 'longtask' });
}

// Section = the last start mark at or above the frame's scroll position
const SECTIONS = [
  ['Hero fly-through', 'hero:home'],
  ['Works', 'hero:works'],
  ['Stills', 'contact:stills'],
  ['Stills → runway', 'contact:runway'], // the pan carrying the stills out
  ['Contact', 'contact:contact'],
  ['About', 'about:about'],
];
function sectionOf(y, overlay, marks) {
  if (overlay) return overlay === 'view-all-works' ? 'All Works' : overlay === 'view-all-stills' ? 'All Stills' : overlay;
  let name = SECTIONS[0][0];
  for (const [label, key] of SECTIONS) if (marks[key] != null && y >= marks[key] - 1) name = label;
  return name;
}

const pct = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];

function summarise(frames, longTasks, marks) {
  const groups = new Map();
  const add = (k, v) => { if (!groups.has(k)) groups.set(k, { dts: [], long: [] }); groups.get(k)[v.dt != null ? 'dts' : 'long'].push(v.dt ?? v.ms); };
  for (const [, dt, y, ov] of frames) { const g = sectionOf(y, ov, marks); add(g, { dt }); add('All', { dt }); }
  for (const [, ms, y, ov] of longTasks) { const g = sectionOf(y, ov, marks); add(g, { ms }); add('All', { ms }); }
  const order = [...SECTIONS.map(s => s[0]), 'All Works', 'All Stills', 'All'];
  const rows = [];
  for (const name of [...order, ...[...groups.keys()].filter(k => !order.includes(k))]) {
    const g = groups.get(name);
    if (!g || !g.dts.length) continue;
    const s = [...g.dts].sort((a, b) => a - b);
    const over = (ms) => (100 * s.filter(d => d > ms).length / s.length).toFixed(1);
    rows.push({
      name, n: s.length, median: pct(s, 0.5).toFixed(1), p95: pct(s, 0.95).toFixed(1),
      over16: over(16.7), over33: over(33.4), max: s[s.length - 1].toFixed(0),
      long: g.long.length, longMs: g.long.reduce((a, b) => a + b, 0),
    });
  }
  return rows;
}

function table(rows) {
  const head = '| Section | Frames | Median ms | p95 ms | >16.7 ms | >33 ms | Longest ms | Long tasks (total ms) |\n|---|---|---|---|---|---|---|---|';
  return [head, ...rows.map(r => `| ${r.name} | ${r.n} | ${r.median} | ${r.p95} | ${r.over16}% | ${r.over33}% | ${r.max} | ${r.long} (${r.longMs}) |`)].join('\n');
}

async function waitFor(page, fn, timeout, ...fnArgs) {
  try { await page.waitForFunction(fn, { timeout, polling: 100 }, ...fnArgs); return true; } catch { return false; }
}

// Layers the compositor holds and a rough memory figure (w × h × 4 bytes for each
// layer that draws content; the GPU tiles big layers, so this overstates those)
async function layerSnapshot(cdp) {
  const tree = new Promise((res) => cdp.once('LayerTree.layerTreeDidChange', (e) => res(e.layers)));
  await cdp.send('LayerTree.enable');
  const layers = await Promise.race([tree, sleep(4000).then(() => null)]);
  await cdp.send('LayerTree.disable');
  if (!layers) return { layers: '?', drawing: '?', mb: '?' };
  const drawing = layers.filter(l => l.drawsContent);
  const mb = drawing.reduce((s, l) => s + l.width * l.height * 4, 0) / 1048576;
  return { layers: layers.length, drawing: drawing.length, mb: mb.toFixed(0) };
}

async function wheel(cdp, n, deltaY = NOTCH_PX) {
  for (let i = 0; i < n; i++) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 960, y: 540, deltaX: 0, deltaY });
    await sleep(NOTCH_GAP_MS);
  }
}

// Open an overlay through the rail's event, scroll and move about inside it, close it
async function visitOverlay(page, cdp, id, closer) {
  await sleep(800); // let Lenis settle first
  await page.evaluate((id) => window.dispatchEvent(new CustomEvent('open-view-all', { detail: { id } })), id);
  await waitFor(page, (id) => window.__perf.overlay === `view-all-${id}`, 5000, id);
  await sleep(1500);
  // A slow loop of the mouse, for All Stills' pointer-driven pan and the cursor
  for (let a = 0; a <= 2 * Math.PI; a += Math.PI / 30) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(960 + 500 * Math.cos(a)), y: Math.round(540 + 300 * Math.sin(a)) });
    await sleep(30);
  }
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 540 });
  await wheel(cdp, OVERLAY_NOTCHES);
  await sleep(800);
  await wheel(cdp, OVERLAY_NOTCHES, -NOTCH_PX);
  await sleep(800);
  await page.evaluate((closer) => window[closer](), closer);
  await waitFor(page, () => window.__perf.overlay === null, 5000);
  await sleep(1500);
}

async function run(rate, stamp) {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: false,
    defaultViewport: VIEWPORT,
    args: [
      `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
      // Keep the run honest if another window covers this one
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  try {
    const page = await browser.newPage();
    const cdp = await page.createCDPSession();
    await page.evaluateOnNewDocument(recorder);
    await page.goto(URL_, { waitUntil: 'load', timeout: 60000 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });

    const gpu = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
    });
    const lifted = await waitFor(page, () => !document.querySelector('.hero-curtain'), CURTAIN_TIMEOUT_MS);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 540 });
    await sleep(1500);
    const layerRows = [];
    if (LAYERS) layerRows.push(['Hero at rest', await layerSnapshot(cdp)]);

    // Display refresh, so the numbers read right on a 144 Hz panel
    const vsync = await page.evaluate(() => new Promise((res) => {
      const ts = [];
      const f = (t) => { ts.push(t); ts.length < 61 ? requestAnimationFrame(f) : res(((ts[60] - ts[0]) / 60).toFixed(2)); };
      requestAnimationFrame(f);
    }));

    const tracePath = resolve(OUT, `${stamp}-x${rate}.json`);
    if (WRITE_TRACE) await page.tracing.start({ path: tracePath, screenshots: false });
    await page.evaluate(() => { window.__perf.recording = true; });

    const marks = () => page.evaluate(() => ({ ...window.__perf.marks }));
    const y = () => page.evaluate(() => Math.round(scrollY));
    const max = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const visited = { works: false, stills: false };
    const started = Date.now();
    let lastY = -1;
    let stillSince = Date.now();

    while (Date.now() - started < RUN_LIMIT_MS) {
      const m = await marks();
      const now = await y();
      const mid = (a, b) => (m[a] != null && m[b] != null ? (m[a] + m[b]) / 2 : null);
      const worksMid = mid('hero:works', 'hero:works-hold-end');
      const stillsMid = mid('contact:stills', 'contact:stills-hold-end');
      if (!visited.works && worksMid != null && now >= worksMid) {
        visited.works = true;
        await visitOverlay(page, cdp, 'works', 'closeViewAll');
        continue;
      }
      if (!visited.stills && stillsMid != null && now >= stillsMid) {
        visited.stills = true;
        await visitOverlay(page, cdp, 'stills', 'closeViewAllStills');
        continue;
      }
      const point = LAYERS && LAYER_POINTS[layerRows.length - 1];
      if (point && point[1](m) != null && now >= point[1](m)) {
        await sleep(1500);
        layerRows.push([point[0], await layerSnapshot(cdp)]);
        continue;
      }
      if (now !== lastY) { lastY = now; stillSince = Date.now(); }
      else if (now >= (await max()) - 2 && Date.now() - stillSince > END_IDLE_MS) break;
      await wheel(cdp, 4);
    }
    const timedOut = Date.now() - started >= RUN_LIMIT_MS;

    await page.evaluate(() => { window.__perf.recording = false; });
    if (WRITE_TRACE) await page.tracing.stop();
    const data = await page.evaluate(() => window.__perf);
    await writeFile(resolve(OUT, `${stamp}-frames-x${rate}.json`), JSON.stringify(data));
    return {
      rate, gpu, vsync, lifted, timedOut, visited, seconds: Math.round((Date.now() - started) / 1000),
      layerRows,
      rows: summarise(data.frames, data.longTasks, data.marks),
      trace: WRITE_TRACE ? tracePath : null,
    };
  } finally {
    await browser.close();
  }
}

await mkdir(OUT, { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
let md = `# Perf trace ${stamp}\n\nURL ${URL_}, viewport ${VIEWPORT.width}×${VIEWPORT.height} @1×, wheel ${NOTCH_PX}px every ${NOTCH_GAP_MS} ms.\n`;
for (const rate of RATES) {
  console.log(`CPU ${rate}× …`);
  const r = await run(rate, stamp);
  const notes = [
    `GPU: ${r.gpu}`, `frame interval at rest ${r.vsync} ms`, `${r.seconds} s`,
    !r.lifted && 'curtain never lifted (timed out)',
    r.timedOut && 'RUN LIMIT HIT before the end of the page',
    !r.visited.works && 'All Works not visited', !r.visited.stills && 'All Stills not visited',
  ].filter(Boolean).join('; ');
  const layers = r.layerRows.length
    ? `\n| Point | Layers | Drawing | ~MB |\n|---|---|---|---|\n${r.layerRows.map(([n, l]) => `| ${n} | ${l.layers} | ${l.drawing} | ${l.mb} |`).join('\n')}\n`
    : '';
  const block = `\n## CPU ${rate}×\n\n${notes}\n\n${table(r.rows)}\n${layers}${r.trace ? `\nTrace: ${r.trace}\n` : ''}`;
  console.log(block);
  md += block;
}
await writeFile(resolve(OUT, `${stamp}-summary.md`), md);
console.log(`\nSummary: ${resolve(OUT, `${stamp}-summary.md`)}`);
