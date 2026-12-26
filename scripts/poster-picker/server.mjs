// Poster picker: a local page for choosing each video's poster frames.
//   npm run posters      then open the printed address
// Never deployed (Vite doesn't build scripts/). Picks are saved to
// shared/content/poster-picks.json and the posters are built at once, so the dev site
// shows them on the next reload. See scripts/poster-frames.mjs for what gets written.

import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { projects } from '../../shared/content/projects.js';
import {
  buildPosters, grabFrame, playableFile, probeMaster, readPicks, readSources, savePick, snapToFrame, suggestTimes,
} from '../poster-frames.mjs';

const PORT = Number(process.env.PORT) || 5190;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const byId = new Map(projects.map((p) => [p.id, p]));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime',
};
// Only these are served as files: the picker's own, the site's tokens, built posters
const STATIC = {
  '/': path.join(HERE, 'index.html'),
  '/picker.js': path.join(HERE, 'picker.js'),
  '/picker.css': path.join(HERE, 'picker.css'),
  '/design-tokens.css': 'design-tokens.css',
};

// Masters don't change while the picker runs, so probe each once
const probes = new Map();
function masterInfo(id) {
  if (!probes.has(id)) probes.set(id, probeMaster(readSources()[id]));
  return probes.get(id);
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

// Range requests, or the <video> can't seek
function streamFile(req, res, file) {
  const size = statSync(file).size;
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (!range) {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' });
    return createReadStream(file).pipe(res);
  }
  const start = range[1] ? Number(range[1]) : size - Number(range[2]);
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  res.writeHead(206, {
    'Content-Type': type, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes',
    'Content-Range': `bytes ${start}-${end}/${size}`,
  });
  createReadStream(file, { start, end }).pipe(res);
}

function listProjects() {
  const picks = readPicks();
  const sources = readSources();
  return projects.map((p) => ({
    id: p.id,
    title: p.title,
    aspect: p.aspect,
    hasMaster: Boolean(sources[p.id] && existsSync(sources[p.id])),
    picks: picks[p.id] ?? null,
  }));
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || '{}');
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const parts = url.pathname.split('/').filter(Boolean);
  try {
    if (STATIC[url.pathname]) {
      const file = STATIC[url.pathname];
      return send(res, 200, readFileSync(file), TYPES[path.extname(file)] || TYPES['.html']);
    }
    if (parts[0] === 'posters' && parts.length === 2 && /^[a-z0-9-]+\.webp$/.test(parts[1])) {
      const file = path.join('public/posters', parts[1]);
      return existsSync(file) ? send(res, 200, readFileSync(file), TYPES['.webp']) : send(res, 404, 'Not found', 'text/plain');
    }

    const id = parts[1];
    const project = id && byId.get(id);
    if (parts[0] === 'api' && parts[1] === 'projects') return send(res, 200, listProjects());
    if (!project) return send(res, 404, { error: 'Unknown project' });

    // /video/<id>: what the browser plays (the master, or its web cut for HEVC)
    if (parts[0] === 'video') {
      const file = playableFile(id);
      return file ? streamFile(req, res, file) : send(res, 404, { error: 'No master' });
    }
    // /frame/<id>?t=: the exact frame the posters will be cut from, small JPEG
    if (parts[0] === 'frame') {
      const { fps } = masterInfo(id);
      const png = grabFrame(readSources()[id], Number(url.searchParams.get('t')), fps, 640);
      const sharp = (await import('sharp')).default;
      return send(res, 200, await sharp(png).jpeg({ quality: 82 }).toBuffer(), 'image/jpeg');
    }
    // /info/<id>: frame rate and length for stepping, plus the suggestion
    if (parts[0] === 'info') {
      const { fps, duration, codec } = masterInfo(id);
      return send(res, 200, { fps, duration, codec, suggested: suggestTimes(id, project.aspect) });
    }
    // POST /pick/<id> { times }: save and build the posters now
    if (parts[0] === 'pick' && req.method === 'POST') {
      const { fps } = masterInfo(id);
      const { times } = await readBody(req);
      const clean = (times ?? []).map((t) => snapToFrame(Number(t), fps));
      if (clean.length !== (project.aspect === '9:16' ? 3 : 1) || clean.some((t) => !Number.isFinite(t))) {
        return send(res, 400, { error: 'Wrong number of frames' });
      }
      const written = await buildPosters(id, clean, project.aspect);
      savePick(id, clean);
      return send(res, 200, { times: clean, written });
    }
    return send(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: error.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\nPoster picker: http://localhost:${PORT}\n(Ctrl+C to stop. Commit public/posters and shared/content/poster-picks.json when done.)\n`);
});
