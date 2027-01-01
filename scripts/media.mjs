// Media pipeline for project videos (PLAN.md Phase 5), and the R2 upload for stills too.
//
//   npm run media:encode -- <id> "<source.mp4>" [--from <sec>] [--length <sec>] [--poster "<image>"]
//   npm run media:poster -- <id> "<image>"      your own poster, no re-encode
//   npm run media:poster -- <id> <sec>          a different frame from the master
//   npm run posters                             pick frames by eye instead (scripts/poster-picker/);
//                                               a 9:16 project picked there also gets its 3-frame strip
//   npm run media:posters -- [<id> ...]         rebuild picked posters from shared/content/poster-picks.json
//                                               (no ids = every pick), e.g. after a layout change
//   npm run media:720 -- [<id> ...]             only the 720p cut, from the remembered master
//                                               (no ids = every project in media/sources.json without one)
//   npm run media:logo                          About's liquid logo with alpha (see encodeLiquidLogo)
//   npm run media:intro                         the hero intro, alpha stacked under colour (see encodeIntro)
//   npm run media:upload -- [<id> ...]          those projects' videos (no ids = all of media/videos and media/stills)
//   npm run media:upload -- --pending [--dry-run]   only new or re-encoded files, videos and stills (the publish step)
//
// encode writes four files per project, named by its `id` in shared/content/projects.js:
//   media/videos/<id>.mp4          full cut, opened in the detail overlay (sound)
//   media/videos/<id>-720.mp4      the same cut at 720p, for slow connections (video-playback.js)
//   media/videos/<id>-preview.mp4  short silent loop the tiles play while on screen
//   public/posters/<id>.webp       frame shown before and instead of playback
// media/ is gitignored and mirrored to R2 by upload; posters are committed with the site.
// media/stills/ is written by scripts/stills.mjs; upload sends it to the same bucket.
// media/sources.json remembers each id's master, so `media:poster <id> <sec>` can grab a frame.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { projects } from '../shared/content/projects.js';
import { buildPosters, readPicks } from './poster-frames.mjs';

const VIDEO_DIR = 'media/videos';
const STILLS_DIR = 'media/stills';
const POSTER_DIR = 'public/posters';
const SOURCES_FILE = 'media/sources.json';
const UPLOADED_FILE = 'media/uploaded.json'; // R2 key → upload time, for --pending
const BUCKET = process.env.R2_BUCKET || 'najah-luthfi-media';
// Object names are stable (re-encoding overwrites them), so cache for a week rather
// than forever: a re-cut reaches visitors without renaming every key.
const CACHE_CONTROL = 'public, max-age=604800';

// Long-side caps. The full cut matches the largest detail view (65% of a 1600px row on a
// 2x screen ≈ 2080px, so 1080p); previews only fill a tile, at most 920 CSS px.
const FULL_LONG_SIDE = 1920;
const PREVIEW_LONG_SIDE = 1280;
// The slow-connection rendition: the detail view picks it on Save-Data or when the
// browser rates the connection 3G or worse, where the 1080p cut's 8 Mbps peaks stall.
const SLOW_LONG_SIDE = 1280;

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function run(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) fail(`${cmd} failed (exit ${result.status ?? result.error?.message}).`);
}

function probe(file) {
  const result = spawnSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file,
  ], { encoding: 'utf8' });
  if (result.status !== 0) fail(`ffprobe could not read ${file}`);
  const info = JSON.parse(result.stdout);
  return {
    width: info.streams[0].width,
    height: info.streams[0].height,
    duration: Number(info.format.duration),
  };
}

// Scale so the long side is at most `max` without upscaling; -2 keeps the other side even,
// which yuv420p H.264 requires.
const fitLongSide = (max) =>
  `scale='if(gte(iw,ih),min(${max},iw),-2)':'if(gte(iw,ih),-2,min(${max},ih))'`;

function readSources() {
  return existsSync(SOURCES_FILE) ? JSON.parse(readFileSync(SOURCES_FILE, 'utf8')) : {};
}

function rememberSource(id, source) {
  writeFileSync(SOURCES_FILE, JSON.stringify({ ...readSources(), [id]: source }, null, 2) + '\n');
}

function checkId(id) {
  if (!/^[a-z0-9-]+$/.test(id)) fail(`"${id}" is not a slug. Use the project's id from projects.js.`);
}

// Either a frame `at` seconds into `source`, or Najah's own `image`. Both are fitted to the
// same long side as the preview, so the poster sits exactly under the loop.
function writePoster(id, { source, at, image }) {
  mkdirSync(POSTER_DIR, { recursive: true });
  const poster = path.join(POSTER_DIR, `${id}.webp`);
  const input = image ? ['-i', image] : ['-ss', String(at), '-i', source];
  run('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'warning', ...input,
    '-frames:v', '1', '-vf', fitLongSide(PREVIEW_LONG_SIDE), '-c:v', 'libwebp', '-quality', '80', poster,
  ]);
  return poster;
}

// About's liquid logo, rendered by Najah on black, with the black turned into alpha
// in the file (PLAN.md 10.8a): the page's old live SVG key, baked in, so browsers that
// play VP9 alpha draw the video as is. Safari can't: for it and for phones
// the same frames go out as colour over alpha (STACKED_LOGO). Alpha is that key's formula (2.4 R + 1.6 G + 0.6 B on the
// sRGB values, clamped), colour left as is (straight alpha, which is what VP9 alpha
// and the key both give), so it composites the same: checked in Chrome over a
// dark and a lit backdrop (2026-11-03; numbers below).
const LIQUID_LOGO = [
  // The loop master's last frame repeats its first: dropped, or the wrap stutters
  { master: 'resources/NL Liquid Logo Intro.mov', key: 'liquid-logo-intro', frames: 31 },
  { master: 'resources/NL Liquid Logo Loop.mov', key: 'liquid-logo', frames: 119 },
];
const ALPHA_FROM_LUMA = "geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='clip(2.4*r(X,Y)+1.6*g(X,Y)+0.6*b(X,Y),0,255)'";
const LUMA_KEY = [
  'scale=in_color_matrix=bt709:in_range=tv:out_range=pc', 'format=gbrap',
  ALPHA_FROM_LUMA,
  'scale=out_color_matrix=bt709:out_range=tv', 'format=yuva420p',
].join(',');

// Colour in the top 720 rows, alpha as grey from row 736: the 16-row gap keeps the two
// halves in separate H.264 blocks. sections/about/stacked-video.js puts them together
// and must match these numbers. Committed with the site, as the hero intro is and for
// the same reason (WebGL needs a same-origin video; Najah, 2027-01-01): 181 KB the pair.
const STACKED_LOGO_DIR = 'resources/logo';
const STACKED_LOGO = [
  `[0:v]scale=960:720:flags=lanczos:in_color_matrix=bt709:in_range=tv:out_range=pc,format=gbrap,${ALPHA_FROM_LUMA},split[colour][key]`,
  '[colour]format=gbrp,format=rgb24,pad=960:1456:0:0:black[colourpad]',
  '[key]alphaextract,format=gray,format=rgb24[mask]',
  '[colourpad][mask]overlay=0:736,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]',
].join(';');

function encodeLiquidLogo() {
  mkdirSync(VIDEO_DIR, { recursive: true });
  mkdirSync(STACKED_LOGO_DIR, { recursive: true });
  for (const { master, key, frames } of LIQUID_LOGO) {
    if (!existsSync(master)) fail(`Master not found: ${master}`);
    const video = path.join(VIDEO_DIR, `${key}.webm`);
    const poster = path.join(POSTER_DIR, `${key}-alpha.webp`);
    console.log(`\n→ ${video}`);
    // CRF 40: alpha is coded as a second picture, so CRF 30 tripled the MP4's size
    // (loop 484 KB vs 164). Measured against the filtered MP4 in Chrome at 2x over
    // dark and lit backdrops, CRF 30/36/42 gave mean 0.25/0.26/0.30 of 255, and side
    // by side crops can't be told apart; 40 sits under the MP4's size.
    run('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'warning', '-i', master, '-frames:v', String(frames),
      '-vf', LUMA_KEY, '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-row-mt', '1',
      '-auto-alt-ref', '0', '-an',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      video,
    ]);
    // The poster is the first frame, as the MP4 path's posters are
    console.log(`→ ${poster}`);
    run('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'warning', '-i', master, '-frames:v', '1',
      '-vf', LUMA_KEY, '-c:v', 'libwebp', '-quality', '80', poster,
    ]);
    const stacked = path.join(STACKED_LOGO_DIR, `${key}-stacked.mp4`);
    console.log(`→ ${stacked}`);
    run('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'warning', '-i', master, '-frames:v', String(frames),
      '-filter_complex', STACKED_LOGO, '-map', '[v]', '-an',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-profile:v', 'high', '-movflags', '+faststart',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      stacked,
    ]);
    console.log(`  ${megabytes(video)}, poster ${megabytes(poster)}, stacked ${megabytes(stacked)}`);
  }
  console.log('\nThen: npm run media:upload -- --pending (and commit the posters and the stacked MP4s)\n');
}

// The hero's opening intro (sections/hero/hero-intro.js), rendered by Najah as
// ProRes 4444 with straight alpha. Browsers have no see-through video that works
// everywhere (VP9 alpha is Chrome/Firefox only, HEVC alpha is Safari only and can
// only be encoded on a Mac), so the alpha goes into the picture: colour in the top
// 1080 rows, alpha as grey from row 1088, and the page's shader puts them back
// together. The 8-row gap puts the alpha on H.264's 16-row macroblock grid
// (1080 isn't on it), so neither half's compression bleeds into the other; the
// height is padded to 2176 for the same reason.
// Committed with the site, not on R2 (Najah, 2026-11-24): WebGL can only read a
// cross-origin video's pixels with CORS headers, which the media domain doesn't send.
// CRF 22: 656 KB; colour PSNR 40.4 dB against the master vs 41.1 at CRF 18 (2.5 MB),
// both held back by 4:2:0 chroma, and side-by-side crops can't be told apart.
const INTRO_MASTER = 'works/intro/NL Intro.mov';
const INTRO_FILE = 'resources/intro/intro-stacked-alpha.mp4';
const INTRO_STACK = [
  '[0:v]split[colour][alpha]',
  '[colour]format=gbrp,format=rgb24,pad=1920:2176:0:0:black[colourpad]',
  '[alpha]alphaextract,format=gray,format=rgb24[mask]',
  '[colourpad][mask]overlay=0:1088,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]',
].join(';');

function encodeIntro() {
  if (!existsSync(INTRO_MASTER)) fail(`Master not found: ${INTRO_MASTER}`);
  mkdirSync(path.dirname(INTRO_FILE), { recursive: true });
  console.log(`\n→ ${INTRO_FILE}`);
  run('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'warning', '-i', INTRO_MASTER,
    '-filter_complex', INTRO_STACK, '-map', '[v]', '-an',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-profile:v', 'high', '-tune', 'film',
    '-movflags', '+faststart',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    INTRO_FILE,
  ]);
  console.log(`  ${megabytes(INTRO_FILE)}\n\nThen commit it: it ships with the site.\n`);
}

function readStringFlag(args, name) {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return null;
  const value = args[i + 1];
  if (!value) fail(`--${name} needs a value.`);
  args.splice(i, 2);
  return value;
}

function readFlag(args, name, fallback) {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const value = Number(args[i + 1]);
  if (!Number.isFinite(value) || value < 0) fail(`--${name} needs a number of seconds.`);
  args.splice(i, 2);
  return value;
}

const megabytes = (file) => {
  const bytes = statSync(file).size;
  return bytes < 1e6 ? `${Math.round(bytes / 1e3)} KB` : `${(bytes / 1e6).toFixed(1)} MB`;
};

function encode(args) {
  const length = readFlag(args, 'length', 8);
  const fromFlag = readFlag(args, 'from', null);
  const posterImage = readStringFlag(args, 'poster');
  const [id, source] = args;
  if (!id || !source) fail('Usage: npm run media:encode -- <id> "<source.mp4>" [--from <sec>] [--length <sec>] [--poster "<image>"]');
  checkId(id);
  if (!existsSync(source)) fail(`Source not found: ${source}`);
  if (posterImage && !existsSync(posterImage)) fail(`Poster image not found: ${posterImage}`);

  mkdirSync(VIDEO_DIR, { recursive: true });
  rememberSource(id, source);

  const src = probe(source);
  // Default to 10% in: openings are usually black or a title card.
  const from = Math.min(fromFlag ?? src.duration * 0.1, Math.max(0, src.duration - length));
  const full = path.join(VIDEO_DIR, `${id}.mp4`);
  const preview = path.join(VIDEO_DIR, `${id}-preview.mp4`);

  console.log(`\n→ full cut: ${full}`);
  run('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'warning', '-stats', '-i', source,
    '-map', '0:v:0', '-map', '0:a:0?', '-vf', fitLongSide(FULL_LONG_SIDE),
    // CRF 20 keeps grain and gradients clean; the maxrate cap stops action-heavy shots
    // from spiking past what a home connection streams without stalling.
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M',
    '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k',
    // faststart moves the index to the front so playback starts before the download ends.
    '-movflags', '+faststart', full,
  ]);

  const slow = encodeSlowCut(id, source);

  console.log(`\n→ preview loop (${from.toFixed(1)}s + ${length}s): ${preview}`);
  run('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'warning', '-stats',
    '-ss', String(from), '-t', String(length), '-i', source,
    '-map', '0:v:0', '-an', '-vf', fitLongSide(PREVIEW_LONG_SIDE),
    // Tiles are small and muted, and up to ~16 play at once in View All, so trade detail
    // for a light decode and download.
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '3M', '-bufsize', '6M',
    '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', preview,
  ]);

  console.log(`\n→ poster${posterImage ? ` from ${posterImage}` : ''}`);
  // Default: the frame the preview opens on, so poster → playback doesn't jump.
  const poster = writePoster(id, posterImage ? { image: posterImage } : { source, at: from });

  const aspect = src.width >= src.height ? '16:9' : '9:16';
  console.log(`
Done: full ${megabytes(full)}, 720p ${megabytes(slow)}, preview ${megabytes(preview)}, poster ${megabytes(poster)}.

Set these on '${id}' in shared/content/projects.js:
  durationSec: ${Math.round(src.duration)}, aspect: '${aspect}',
  videoUrl: 'videos/${id}.mp4', previewUrl: 'videos/${id}-preview.mp4', posterUrl: '/posters/${id}.webp'

Then: npm run media:upload -- ${id}
`);
}

// 720p for slow connections: the same cut and sound, CRF 23 and a 3 Mbps cap so
// it streams where the 1080p one stalls.
function encodeSlowCut(id, source) {
  const out = path.join(VIDEO_DIR, `${id}-720.mp4`);
  console.log(`\n→ 720p cut: ${out}`);
  run('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'warning', '-stats', '-i', source,
    '-map', '0:v:0', '-map', '0:a:0?', '-vf', fitLongSide(SLOW_LONG_SIDE),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', '3M', '-bufsize', '6M',
    '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k',
    '-movflags', '+faststart', out,
  ]);
  return out;
}

// The 720p cut alone, for projects encoded before it existed. Masters come from
// media/sources.json; one that has moved since is listed at the end.
function encodeSlowCuts(ids) {
  const sources = readSources();
  const todo = ids.length ? ids : Object.keys(sources)
    .filter(id => !existsSync(path.join(VIDEO_DIR, `${id}-720.mp4`)));
  if (!todo.length) return console.log('\nEvery project in media/sources.json already has a 720p cut.\n');
  mkdirSync(VIDEO_DIR, { recursive: true });
  const missing = [];
  for (const [i, id] of todo.entries()) {
    checkId(id);
    const source = sources[id];
    if (!source || !existsSync(source)) { missing.push(id); continue; }
    console.log(`\n[${i + 1}/${todo.length}] ${id}`);
    console.log(`  ${megabytes(encodeSlowCut(id, source))}`);
  }
  if (missing.length) console.log(`\nNo master found for: ${missing.join(', ')} (re-run media:encode for those)`);
  console.log('\nThen: npm run media:upload -- --pending\n');
}

function poster(args) {
  const [id, choice] = args;
  if (!id || choice === undefined) fail('Usage: npm run media:poster -- <id> "<image>" | <seconds>');
  checkId(id);

  let file;
  if (existsSync(choice)) {
    file = writePoster(id, { image: choice });
  } else if (Number.isFinite(Number(choice))) {
    const source = readSources()[id];
    if (!source || !existsSync(source)) fail(`No master on record for "${id}". Run media:encode for it first.`);
    file = writePoster(id, { source, at: Number(choice) });
  } else {
    fail(`"${choice}" is neither an image file nor a number of seconds.`);
  }
  console.log(`\nPoster written: ${file} (${megabytes(file)}). Commit it; posterUrl stays '/posters/${id}.webp'.\n`);
  if (readPicks()[id]) console.log(`Note: ${id} has picked frames (npm run posters); media:posters would put the picked poster back.\n`);
}

// Rebuild posters from the saved picks: same frames, current layout (poster-frames.mjs)
async function rebuildPickedPosters(ids) {
  const picks = readPicks();
  const aspects = Object.fromEntries(projects.map((p) => [p.id, p.aspect]));
  const todo = ids.length ? ids : Object.keys(picks);
  if (!todo.length) return console.log('\nNo picks yet. Choose frames with: npm run posters\n');
  for (const [i, id] of todo.entries()) {
    if (!picks[id]) fail(`No picked frames for "${id}" in shared/content/poster-picks.json`);
    if (!aspects[id]) fail(`"${id}" is not a project in shared/content/projects.js`);
    const written = await buildPosters(id, picks[id], aspects[id]);
    console.log(`[${i + 1}/${todo.length}] ${written.map((f) => `${f} (${megabytes(f)})`).join(', ')}`);
  }
  console.log('\nCommit public/posters.\n');
}

function readUploaded() {
  return existsSync(UPLOADED_FILE) ? JSON.parse(readFileSync(UPLOADED_FILE, 'utf8')) : {};
}

// Every uploadable file under media/, keyed as on R2 (the path inside media/)
function localMedia() {
  const list = (dir, ext, type) => (existsSync(dir) ? readdirSync(dir) : [])
    .filter(f => f.endsWith(ext))
    .map(f => ({ key: `${path.basename(dir)}/${f}`, file: `${dir}/${f}`, type }));
  return [
    ...list(VIDEO_DIR, '.mp4', 'video/mp4'),
    ...list(VIDEO_DIR, '.webm', 'video/webm'),
    ...list(STILLS_DIR, '.webp', 'image/webp'),
  ];
}

// Pending = never uploaded, or re-encoded since (newer mtime than the recorded upload).
const isPending = ({ key, file }, uploaded) => !(key in uploaded) || statSync(file).mtimeMs > uploaded[key];

// A project's videos (full, 720p, preview); ids name projects, so they never pick out stills
const isProjectVideo = (key, ids) => ids.includes(key.replace(/^videos\//, '').replace(/(-preview|-720)?\.mp4$/, ''));

function upload(args) {
  const pendingOnly = args.includes('--pending');
  const dryRun = args.includes('--dry-run');
  const ids = args.filter(a => !a.startsWith('--'));

  const uploaded = readUploaded();
  const files = localMedia()
    .filter(m => ids.length === 0 || isProjectVideo(m.key, ids))
    .filter(m => !pendingOnly || isPending(m, uploaded));

  if (files.length === 0) {
    if (pendingOnly) return console.log('\nNothing pending: every encoded video and still is already on R2.\n');
    fail(ids.length ? `No encoded files in ${VIDEO_DIR} for: ${ids.join(', ')}` : 'Nothing to upload: media/ is empty. Run media:encode or media:stills first.');
  }
  if (dryRun) {
    console.log(`\n${files.length} file(s) would upload to ${BUCKET}:`);
    files.forEach(m => console.log(`  ${m.key} (${megabytes(m.file)})`));
    return console.log('');
  }

  for (const [i, { key, file, type }] of files.entries()) {
    console.log(`\n→ [${i + 1}/${files.length}] ${BUCKET}/${key} (${megabytes(file)})`);
    // shell: true so Windows resolves npx.cmd; every argument is a slug path, no spaces.
    run('npx', [
      '--yes', 'wrangler@4', 'r2', 'object', 'put', `${BUCKET}/${key}`,
      '--file', file, '--remote',
      '--content-type', type, '--cache-control', `"${CACHE_CONTROL}"`,
    ], { shell: true });
    // Recorded after each file, so a batch that fails halfway resumes where it stopped.
    uploaded[key] = Date.now();
    writeFileSync(UPLOADED_FILE, JSON.stringify(uploaded, null, 2) + '\n');
  }
  console.log(`\nUploaded ${files.length} file(s) to ${BUCKET}.`);
}

const [command, ...args] = process.argv.slice(2);
if (command === 'encode') encode(args);
else if (command === 'poster') poster(args);
else if (command === 'posters') await rebuildPickedPosters(args);
else if (command === '720') encodeSlowCuts(args);
else if (command === 'logo') encodeLiquidLogo();
else if (command === 'intro') encodeIntro();
else if (command === 'upload') upload(args);
else fail('Usage: node scripts/media.mjs encode|720|poster|posters|logo|intro|upload ...');
