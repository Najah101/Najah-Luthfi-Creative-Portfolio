// Poster picker page. Times are stored as the centre of the frame they fall in, so
// the server's ffmpeg cut (poster-frames.mjs grabFrame) lands on the frame shown here.
// Every slot image is that cut, fetched from the master, so what's in a slot is
// exactly what the poster will be.

const $ = (id) => document.getElementById(id);
const list = $('reel-list');
const bench = $('bench');
const video = $('player');
const scrub = $('scrub');
const slotsEl = $('slots');
const statusEl = $('status');

const SLOT_NAMES = { '9:16': ['Left', 'Middle · detail', 'Right'], '16:9': ['Poster'] };

let projects = [];
let filter = 'todo';
let current = null; // the open project
const infos = new Map(); // id → { fps, duration, suggested }
const drafts = new Map(); // id → times edited but not saved

const isVertical = (p) => p.aspect === '9:16';
const timesOf = (p) => drafts.get(p.id) ?? p.picks ?? infos.get(p.id)?.suggested ?? [];
const frameUrl = (id, t) => `/frame/${id}?t=${t}`;

function setStatus(text, error = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('is-error', error);
}

// ---- Time ----

const fps = () => infos.get(current.id).fps;
// The frame showing now; the small nudge keeps an exact frame start from flooring
// into the frame before it
const frameIndex = (t) => Math.floor(t * fps() + 1e-6);
const frameCentre = (n) => Number(((n + 0.5) / fps()).toFixed(4));

function seekFrame(n) {
  const last = Math.floor(infos.get(current.id).duration * fps()) - 1;
  video.pause();
  video.currentTime = frameCentre(Math.max(0, Math.min(last, n)));
}

function timecode(t) {
  const n = frameIndex(t);
  const f = Math.round(fps());
  const s = Math.floor(n / f);
  const pad = (v) => String(v).padStart(2, '0');
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}:${pad(n % f)}`;
}

// ---- Reel ----

function renderList() {
  const shown = projects.filter((p) => filter === 'all' || !p.picks || drafts.has(p.id) || p === current);
  list.replaceChildren(...shown.map((p) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'reel-item';
    btn.dataset.id = p.id;
    if (p === current) btn.setAttribute('aria-current', 'true');
    const state = drafts.has(p.id) ? '●' : p.picks ? '✓' : '';
    btn.innerHTML = `
      <span class="reel-aspect ${isVertical(p) ? 'is-vertical' : ''}" aria-hidden="true"></span>
      <span class="reel-title"></span>
      <span class="reel-state ${drafts.has(p.id) ? 'is-dirty' : ''}" aria-label="${drafts.has(p.id) ? 'unsaved' : p.picks ? 'picked' : 'to pick'}">${state}</span>`;
    btn.querySelector('.reel-title').textContent = p.title;
    btn.addEventListener('click', () => open(p.id));
    li.append(btn);
    return li;
  }));
  $('done-count').textContent = projects.filter((p) => p.picks).length;
  $('total-count').textContent = projects.length;
  list.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}

document.querySelectorAll('[data-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderList();
  });
});

// ---- Opening a video ----

async function open(id) {
  const project = projects.find((p) => p.id === id);
  if (!project) return;
  current = project;
  bench.hidden = false;
  $('title').textContent = project.title;
  $('meta').textContent = isVertical(project) ? 'Vertical · three frames' : 'Horizontal · one frame';
  $('preview-detail-fig').hidden = !isVertical(project);
  $('player-frame').classList.toggle('is-vertical', isVertical(project));
  renderList();

  if (!project.hasMaster) {
    slotsEl.replaceChildren();
    setStatus('No master on record for this video (media/sources.json)', true);
    return;
  }
  setStatus('Finding shots…');
  if (!infos.has(id)) {
    const res = await fetch(`/info/${id}`);
    if (!res.ok) return setStatus((await res.json()).error, true);
    infos.set(id, await res.json());
  }
  if (current !== project) return; // switched while loading
  video.src = `/video/${id}`;
  scrub.max = infos.get(id).duration;
  const times = timesOf(project);
  video.currentTime = times[0] ?? 0;
  renderSlots();
  setStatus(project.picks ? 'Saved' : drafts.has(id) ? 'Unsaved changes' : 'Suggested — change any frame, then save');
}

// ---- Slots and previews ----

function renderSlots() {
  const p = current;
  const times = timesOf(p);
  const names = SLOT_NAMES[p.aspect];
  slotsEl.replaceChildren(...names.map((name, i) => {
    const slot = document.createElement('figure');
    slot.className = 'slot';
    slot.innerHTML = `
      <div class="slot-head"><span class="label">${i + 1} · ${name}</span><span class="slot-time"></span></div>
      <button type="button" class="slot-frame ${isVertical(p) ? 'is-vertical' : 'is-horizontal'}" aria-label="Go to this frame"></button>
      <button type="button" class="key-btn slot-use">Use this frame <kbd>${i + 1}</kbd></button>`;
    const t = times[i];
    slot.querySelector('.slot-time').textContent = t == null ? '' : timecode(t);
    const frame = slot.querySelector('.slot-frame');
    // An empty slot stays a black frame until a frame is chosen
    if (t != null) {
      const img = Object.assign(document.createElement('img'), { alt: '' });
      frame.classList.add('is-loading');
      img.addEventListener('load', () => frame.classList.remove('is-loading'));
      img.src = frameUrl(p.id, t);
      frame.append(img);
    }
    frame.addEventListener('click', () => { if (t != null) seekFrame(frameIndex(t)); });
    slot.querySelector('.slot-use').addEventListener('click', () => useFrame(i));
    return slot;
  }));
  renderPreviews(times);
  renderMarks(times);
}

function renderPreviews(times) {
  const imgs = times.map((t) => Object.assign(document.createElement('img'), { src: frameUrl(current.id, t), alt: '' }));
  $('preview-tile').replaceChildren(...imgs);
  if (isVertical(current) && times[1] != null) {
    $('preview-detail').replaceChildren(Object.assign(document.createElement('img'), { src: frameUrl(current.id, times[1]), alt: '' }));
  }
}

function renderMarks(times) {
  const duration = infos.get(current.id).duration;
  $('scrub-marks').replaceChildren(...times.map((t, i) => {
    const mark = document.createElement('span');
    mark.className = 'scrub-mark';
    mark.style.left = `${(t / duration) * 100}%`;
    mark.textContent = i + 1;
    return mark;
  }));
}

function useFrame(i) {
  if (!current || i >= SLOT_NAMES[current.aspect].length) return;
  const times = [...timesOf(current)];
  times[i] = frameCentre(frameIndex(video.currentTime));
  drafts.set(current.id, times);
  renderSlots();
  renderList();
  setStatus('Unsaved changes');
}

$('suggest').addEventListener('click', () => {
  if (!current || !infos.has(current.id)) return;
  drafts.set(current.id, [...infos.get(current.id).suggested]);
  renderSlots();
  renderList();
  setStatus('Suggested frames — save to use them');
});

// ---- Saving ----

async function save() {
  if (!current || !infos.has(current.id)) return;
  const project = current;
  const times = timesOf(project);
  const btn = $('save');
  btn.disabled = true;
  setStatus('Building posters…');
  try {
    const res = await fetch(`/pick/${project.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ times }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error);
    project.picks = body.times;
    drafts.delete(project.id);
    renderList();
    // On to the next video still to pick, in reel order after this one
    const after = [...projects.slice(projects.indexOf(project) + 1), ...projects.slice(0, projects.indexOf(project))];
    const next = after.find((p) => !p.picks && p.hasMaster);
    if (next) await open(next.id);
    else setStatus('Saved. Every video is picked.');
  } catch (error) {
    setStatus(`Not saved: ${error.message}`, true);
  } finally {
    btn.disabled = false;
  }
}

$('save').addEventListener('click', save);

// ---- Player ----

const playBtn = $('play');
playBtn.addEventListener('click', () => (video.paused ? video.play() : video.pause()));
video.addEventListener('play', () => { playBtn.textContent = 'Pause'; });
video.addEventListener('pause', () => { playBtn.textContent = 'Play'; });
$('step-back').addEventListener('click', () => seekFrame(frameIndex(video.currentTime) - 1));
$('step-fwd').addEventListener('click', () => seekFrame(frameIndex(video.currentTime) + 1));

function showTime() {
  if (!current || !infos.has(current.id)) return;
  $('timecode').textContent = `${timecode(video.currentTime)} / ${timecode(infos.get(current.id).duration)}`;
  if (document.activeElement !== scrub) scrub.value = video.currentTime;
}
video.addEventListener('timeupdate', showTime);
video.addEventListener('seeked', showTime);
// timeupdate fires only ~4×/s; follow every frame while playing
function follow() {
  showTime();
  video.requestVideoFrameCallback(follow);
}
video.requestVideoFrameCallback(follow);

scrub.addEventListener('input', () => {
  video.pause();
  video.currentTime = Number(scrub.value);
});
// Let go of the scrubber onto a whole frame, so "use this frame" takes what's shown
scrub.addEventListener('change', () => { seekFrame(frameIndex(Number(scrub.value))); scrub.blur(); });

// ---- Keys ----

window.addEventListener('keydown', (e) => {
  if (!current || e.target.closest?.('input, textarea') && e.target !== scrub) return;
  const visible = [...list.querySelectorAll('.reel-item')];
  const at = visible.findIndex((b) => b.dataset.id === current.id);
  const handled = {
    ' ': () => playBtn.click(),
    ArrowLeft: () => (e.shiftKey ? seekFrame(frameIndex(video.currentTime) - Math.round(fps())) : seekFrame(frameIndex(video.currentTime) - 1)),
    ArrowRight: () => (e.shiftKey ? seekFrame(frameIndex(video.currentTime) + Math.round(fps())) : seekFrame(frameIndex(video.currentTime) + 1)),
    ArrowUp: () => visible[at - 1] && open(visible[at - 1].dataset.id),
    ArrowDown: () => visible[at + 1] && open(visible[at + 1].dataset.id),
    1: () => useFrame(0),
    2: () => useFrame(1),
    3: () => useFrame(2),
    Enter: () => save(),
  }[e.key];
  if (!handled || e.repeat && e.key === 'Enter') return;
  e.preventDefault();
  handled();
});

// ---- Start ----

projects = await (await fetch('/api/projects')).json();
renderList();
const first = projects.find((p) => !p.picks && p.hasMaster) ?? projects[0];
if (first) open(first.id);
