// Poster frames: suggest them, cut them from the masters, build the posters.
// Used by the poster picker (scripts/poster-picker/) and `npm run media:posters`.
//
// Najah's picks live in shared/content/poster-picks.json as { "<id>": [seconds, ...] }:
// one time for a 16:9 project, three for a 9:16 one (left, middle, right). The site
// imports the file to know which vertical projects have a strip (projects.js).
//
// For every picked project this writes:
//   public/posters/<id>.webp        the poster the tile (16:9) and the detail view show;
//                                   for a 9:16 project, its middle frame
//   public/posters/<id>-strip.webp  9:16 only: the three frames side by side, no gap,
//                                   filling a 16:9 tile exactly
// Only the times are stored, so a change to the layout rebuilds every poster from the
// same frames (`npm run media:posters`) without picking again.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export const PICKS_FILE = 'shared/content/poster-picks.json';
const SOURCES_FILE = 'media/sources.json';
const VIDEO_DIR = 'media/videos';
const POSTER_DIR = 'public/posters';
const SUGGESTIONS_FILE = 'media/poster-suggestions.json'; // scene-cut cache, gitignored with media/

// The tile poster's size: the same long side as the preview loop it sits under
// (media.mjs PREVIEW_LONG_SIDE), so poster → playback doesn't change sharpness.
const TILE_W = 1280;
const TILE_H = 720;
const WEBP_QUALITY = 80;

// A scene score over this is a cut. 0.3 is ffmpeg's usual threshold; whip pans and
// flash frames in Najah's edits score lower than real cuts, so they don't split shots.
const CUT_SCORE = 0.3;

export const readJson = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
const writeJson = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');

export const readSources = () => readJson(SOURCES_FILE);
export const readPicks = () => readJson(PICKS_FILE);

// Sorted by id so a pick changes one line in the diff, not the order of the file.
export function savePick(id, times) {
  const picks = { ...readPicks(), [id]: times };
  writeJson(PICKS_FILE, Object.fromEntries(Object.entries(picks).sort(([a], [b]) => a.localeCompare(b))));
}

function ffprobeJson(file, entries) {
  const result = spawnSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', entries, '-of', 'json', file,
  ], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`ffprobe could not read ${file}`);
  return JSON.parse(result.stdout);
}

// What the picker needs to play and step a master: its codec decides whether Chrome
// can play it (HEVC often can't on Windows), its frame rate sets the frame step.
export function probeMaster(file) {
  const info = ffprobeJson(file, 'stream=codec_name,r_frame_rate:format=duration');
  const [num, den] = info.streams[0].r_frame_rate.split('/').map(Number);
  return {
    codec: info.streams[0].codec_name,
    fps: num / (den || 1),
    duration: Number(info.format.duration),
  };
}

// The file a browser plays for `id`: the master when it's H.264, else the 1080p web
// cut (media.mjs encodes it from the whole master, so its timeline is the master's).
export function playableFile(id) {
  const source = readSources()[id];
  if (!source || !existsSync(source)) return null;
  if (probeMaster(source).codec === 'h264') return source;
  const web = path.join(VIDEO_DIR, `${id}.mp4`);
  return existsSync(web) ? web : source;
}

// One frame of `source` as PNG, its long side fitted to `longSide`.
// -ss before -i is an accurate seek when decoding: ffmpeg returns the first frame at
// or after the time. The picker stores frame-centre times (see picker.js frameTime),
// so this asks for half a frame earlier and lands on the frame the browser showed.
export function grabFrame(source, seconds, fps, longSide) {
  const at = Math.max(0, seconds - 0.5 / fps);
  const result = spawnSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-ss', at.toFixed(4), '-i', source,
    '-frames:v', '1',
    '-vf', `scale='if(gte(iw,ih),min(${longSide},iw),-2)':'if(gte(iw,ih),-2,min(${longSide},ih))'`,
    '-f', 'image2pipe', '-c:v', 'png', '-',
  ], { maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0 || !result.stdout.length) {
    throw new Error(`ffmpeg could not grab ${seconds}s of ${source}: ${result.stderr?.toString().trim()}`);
  }
  return result.stdout;
}

// Writes the posters for one project from its picked times (see the header).
export async function buildPosters(id, times, aspect) {
  const source = readSources()[id];
  if (!source || !existsSync(source)) throw new Error(`No master on record for "${id}" (media/sources.json)`);
  const { fps } = probeMaster(source);
  const vertical = aspect === '9:16';
  if (times.length !== (vertical ? 3 : 1)) throw new Error(`${id} needs ${vertical ? 3 : 1} frame(s), got ${times.length}`);

  // Big enough for a strip panel and the 1280 single poster, small enough to move fast
  const frames = times.map((t) => grabFrame(source, t, fps, 1920));
  const written = [];

  // The detail view's poster: the single frame (a vertical project's middle one), at
  // the long side every poster has had, contained in the frame by the detail CSS.
  const single = path.join(POSTER_DIR, `${id}.webp`);
  await sharp(frames[vertical ? 1 : 0])
    .resize(TILE_W, TILE_W, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(single);
  written.push(single);

  if (vertical) {
    // Three equal thirds of the tile (427 + 426 + 427 = 1280). A 9:16 frame is a touch
    // narrower than a third of 16:9 (0.5625 vs 0.593), so each is cropped ~5% top and
    // bottom, centred, to butt edge to edge with no gap.
    const widths = [427, 426, 427];
    let x = 0;
    const panels = [];
    for (const [i, frame] of frames.entries()) {
      const input = await sharp(frame).resize(widths[i], TILE_H, { fit: 'cover', position: 'centre' }).toBuffer();
      panels.push({ input, left: x, top: 0 });
      x += widths[i];
    }
    const strip = path.join(POSTER_DIR, `${id}-strip.webp`);
    await sharp({ create: { width: TILE_W, height: TILE_H, channels: 3, background: '#000' } })
      .composite(panels)
      .webp({ quality: WEBP_QUALITY })
      .toFile(strip);
    written.push(strip);
  }
  return written;
}

// Where the shots change: ffmpeg's scene score on a small, fast decode of the web cut
// (same timeline as the master, far cheaper than a 4K HEVC master). Cached per id.
function sceneCuts(id) {
  const cache = readJson(SUGGESTIONS_FILE);
  if (cache[id]) return cache[id];
  const cheap = [`${id}-720.mp4`, `${id}.mp4`].map((f) => path.join(VIDEO_DIR, f)).find(existsSync)
    ?? readSources()[id];
  const result = spawnSync('ffmpeg', [
    '-hide_banner', '-nostats', '-i', cheap, '-an',
    '-vf', `scale=320:-2,select='gt(scene,${CUT_SCORE})',showinfo`, '-f', 'null', '-',
  ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const cuts = [...(result.stderr ?? '').matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
  writeJson(SUGGESTIONS_FILE, { ...readJson(SUGGESTIONS_FILE), [id]: cuts });
  return cuts;
}

// Suggested times: frames from different shots, spread through the video.
// Openings are often black or a title card and endings a logo, so the first 6% and
// the last 10% are skipped. A vertical video is split into three equal spans and
// gets the longest shot in each; a horizontal one the longest shot in its middle
// stretch. Each shot is sampled 40% in: past the cut's motion blur and before any
// transition out of it.
export function suggestTimes(id, aspect) {
  const source = readSources()[id];
  const { duration, fps } = probeMaster(source);
  const start = duration * 0.06;
  const end = duration * 0.9;
  const edges = [0, ...sceneCuts(id), duration];
  const shots = edges.slice(0, -1).map((a, i) => ({ a, b: edges[i + 1] }));

  const pick = (from, to) => {
    let best = null;
    for (const { a, b } of shots) {
      const lo = Math.max(a, from);
      const hi = Math.min(b, to);
      if (hi - lo <= 0) continue;
      if (!best || hi - lo > best.hi - best.lo) best = { lo, hi };
    }
    const t = best ? best.lo + (best.hi - best.lo) * 0.4 : (from + to) / 2;
    return snapToFrame(t, fps);
  };

  if (aspect !== '9:16') return [pick(duration * 0.15, duration * 0.7)];
  const span = (end - start) / 3;
  return [0, 1, 2].map((i) => pick(start + span * i, start + span * (i + 1)));
}

// The centre of the frame a time falls in, as the picker stores times (see grabFrame).
export function snapToFrame(seconds, fps) {
  return Number(((Math.floor(seconds * fps) + 0.5) / fps).toFixed(4));
}
