// Skills (part 04): an Obsidian-style knowledge graph.
// Three area hubs (skillAreas), every skill spoked to its hub, cross-links between
// related skills (Skill.links). Hovering lights a node and its neighbours and darkens
// the rest; the inspector beside the graph shows what Najah does with that skill.
// Positions come from a small hand-rolled force sim stepped on gsap.ticker; DOM nodes
// and SVG lines only (no Canvas, no library). Prototype: prototypes/skills/graph.html.
import gsap from 'gsap';
import { escapeHTML } from './escape-html.js';
import { perfTier } from '../../shared/perf/perf-tier.js';
import { isMobileLayout } from '../../shared/layout/layout-mode.js';

// Tuned by Najah in the prototype's live settings (2026-09-27)
const SIM = {
  repulsion: 3200,
  spokeLength: 95,
  linkLength: 170,
  spokeStrength: 0.05,
  linkStrength: 0.008,
  anchorPull: 0.025,
  gap: 22,
  friction: 0.84,
  drift: 0.35,
  cursorRadius: 110,
  cursorPush: 0.8
};
const HUB_RADIUS = 30;
const NODE_RADIUS = 18;
// Area anchors as fractions of the field: software high right, AI upper left, craft low
const ANCHORS = { ai: [0.2, 0.28], core: [0.919, 0.093], craft: [0.403, 0.891] };
const SVGNS = 'http://www.w3.org/2000/svg';
// The inspector before anything is picked: how to use the graph, in the words
// of the hand that's holding it (a phone has no hover, no Tab)
const EMPTY = isMobileLayout()
  ? { title: 'Tap a node', body: 'Three areas, one practice. Lines show which skills feed each other. Tap a node to pin it, drag one to rearrange.' }
  : { title: 'Hover a node', body: 'Three areas, one practice. Lines show which skills feed each other. Click a node to pin it, drag to rearrange.' };
const pad2 = (n) => String(n).padStart(2, '0');
const f1 = (v) => v.toFixed(1);

export function createSkillsGraph(stage, { skills, areas, reduceMotion }) {
  const graph = stage.querySelector('.skills-graph');
  const edgeLayer = graph.querySelector('.skills-edges');
  const nodeLayer = graph.querySelector('.skills-nodes');
  const inspArea = stage.querySelector('.skills-insp-area');
  const inspState = stage.querySelector('.skills-insp-state');

  // The inspector changes on every hover and focus, so it is not a live region (it
  // would read out each time). Screen readers hear only a lock or unlock, here.
  const srStatus = document.createElement('p');
  srStatus.className = 'skills-sr-status';
  srStatus.setAttribute('role', 'status');
  stage.appendChild(srStatus);
  let announcedId = null;
  function announceLock() {
    if (lockedId === announcedId) return;
    const n = lockedId && byId[lockedId];
    const prev = announcedId && byId[announcedId];
    announcedId = lockedId;
    srStatus.textContent = n
      ? `${n.name} pinned. ${n.description || ''}`.trim()
      : prev ? `${prev.name} unpinned.` : '';
  }
  const inspBody = stage.querySelector('.skills-insp-body');
  const ethosLines = stage.querySelectorAll('.skills-ethos .skills-mask-inner');
  if (!reduceMotion) gsap.set(ethosLines, { yPercent: 110 });

  // ── Model: hubs + skills; spokes (hub→skill) + cross-links (skill↔skill) ──
  const nodes = [];
  const byId = {};
  const edges = [];
  const hubs = {};
  const members = {};
  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));

  function makeNode(props) {
    const n = {
      x: 0, y: 0, vx: 0, vy: 0, adj: [], spawned: false, pinned: false, dragging: false,
      // Per-node drift frequencies and phases so the idle float never syncs up
      fx: 0.18 + Math.random() * 0.22, fy: 0.15 + Math.random() * 0.2,
      px: Math.random() * Math.PI * 2, py: Math.random() * Math.PI * 2,
      ...props
    };
    nodes.push(n);
    byId[n.id] = n;
    return n;
  }

  areas.forEach((a) => {
    hubs[a.id] = makeNode({ id: `area-${a.id}`, kind: 'hub', group: a.id, name: a.name, abbr: a.name,
      icon: a.icon, description: a.description, r: HUB_RADIUS, mass: 4 });
    members[a.id] = [];
  });
  skills.forEach((s) => {
    if (!hubs[s.group]) return;
    const n = makeNode({ id: s.id, kind: 'skill', group: s.group, name: s.name, abbr: s.abbr, icon: s.icon,
      description: s.description, r: NODE_RADIUS, mass: 1 });
    members[s.group].push(n);
  });

  function makeEdge(a, b, kind) {
    const line = document.createElementNS(SVGNS, 'line');
    line.setAttribute('class', `skills-edge skills-edge--${kind} is-hidden`);
    edgeLayer.appendChild(line);
    const e = { a, b, kind, line };
    edges.push(e);
    a.adj.push({ node: b, edge: e });
    b.adj.push({ node: a, edge: e });
    return e;
  }

  nodes.filter((n) => n.kind === 'skill').forEach((n) => { n.spoke = makeEdge(hubs[n.group], n, 'spoke'); });
  const seen = new Set();
  skills.forEach((s) => (s.links || []).forEach((l) => {
    const key = [s.id, l].sort().join('|');
    if (l === s.id || seen.has(key) || byId[l]?.kind !== 'skill' || !byId[s.id]) return;
    seen.add(key);
    makeEdge(byId[s.id], byId[l], 'link');
  }));
  const linkEdges = edges.filter((e) => e.kind === 'link');
  const skillCount = nodes.filter((n) => n.kind === 'skill').length;
  const countText = `HUBS ${pad2(areas.length)} · SKILLS ${pad2(skillCount)} · LINKS ${pad2(linkEdges.length)}`;

  nodes.forEach((n) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `skills-node skills-node--${n.kind} is-unspawned`;
    el.dataset.cursor = 'INSPECT';
    el.setAttribute('aria-pressed', 'false');
    el.style.setProperty('--r', `${n.r}px`);
    el.setAttribute('aria-label', n.kind === 'hub'
      ? `${n.name} area, ${members[n.group].length} skills`
      : `${n.name}, ${areaById[n.group].name}`);
    const icon = escapeHTML(n.icon);
    const visual = n.icon
      ? `<span class="skills-node-icon" style="-webkit-mask-image:url('${icon}');mask-image:url('${icon}')"></span>`
      : `<span class="skills-node-abbr">${escapeHTML(n.abbr)}</span>`;
    el.innerHTML = `
      <span class="skills-node-body">
        <span class="skills-node-disc">${visual}</span>
        <span class="skills-node-ripple"></span>
      </span>
      <span class="skills-node-label"><span class="skills-node-label-inner">${escapeHTML(n.name)}</span></span>
      <span class="skills-node-lock"></span>`;
    n.el = el;
    n.body = el.querySelector('.skills-node-body');
    n.ripple = el.querySelector('.skills-node-ripple');
    n.labelInner = el.querySelector('.skills-node-label-inner');
    nodeLayer.appendChild(el);
  });

  // ── Field size. Lengths and repulsion scale with it so 1280×720 and 1920×1080 read the same ──
  let W = 1;
  let H = 1;
  const unit = () => Math.min(W, H) / 480;
  function measure() {
    const r = graph.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const sx = W > 1 ? r.width / W : 1;
    const sy = H > 1 ? r.height / H : 1;
    nodes.forEach((n) => { n.x *= sx; n.y *= sy; });
    W = r.width;
    H = r.height;
  }
  measure();
  new ResizeObserver(measure).observe(graph);

  // ── Physics ──
  const isFixed = (n) => n.dragging || n.pinned;
  let pointer = null;
  let hoverId = null;
  let lockedId = null;
  let drag = null;
  let active = false;
  // The idle float: on unless REC pauses it (setDrift), and never in lite
  // (perf-tier.js), where About's lamps hold still too and the float's per-frame
  // line redraws are better spent on the scroll (Najah, 2026-11-03). perfTier()
  // is read each frame, so a mid-visit downgrade settles the nodes in place.
  let drifting = true;

  function step(dt, t) {
    const u = unit();
    const live = nodes.filter((n) => n.spawned);
    const rep = SIM.repulsion * u * u;

    // Repulsion + collision (O(n²) is nothing at 20 nodes)
    for (let i = 0; i < live.length; i++) {
      const p = live[i];
      for (let j = i + 1; j < live.length; j++) {
        const q = live[j];
        let dx = q.x - p.x;
        let dy = q.y - p.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = dx * dx + dy * dy; }
        const d = Math.sqrt(d2);
        const ux = dx / d;
        const uy = dy / d;
        // Floor on d² keeps near-overlaps from exploding; collision handles those instead
        const f = (rep / Math.max(d2, 900)) * dt;
        p.vx -= (ux * f) / p.mass; p.vy -= (uy * f) / p.mass;
        q.vx += (ux * f) / q.mass; q.vy += (uy * f) / q.mass;

        const min = p.r + q.r + SIM.gap;
        if (d < min) {
          const pf = isFixed(p);
          const qf = isFixed(q);
          if (pf && qf) continue;
          const wp = pf ? 0 : qf ? 1 : q.mass / (p.mass + q.mass);
          const wq = qf ? 0 : pf ? 1 : p.mass / (p.mass + q.mass);
          const c = (min - d) * 0.5;
          p.x -= ux * c * wp; p.y -= uy * c * wp;
          q.x += ux * c * wq; q.y += uy * c * wq;
        }
      }
    }

    // Springs. Rest length is measured rim to rim, so bigger hubs don't swallow their spokes.
    for (const e of edges) {
      const { a, b } = e;
      if (!a.spawned || !b.spawned) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const spoke = e.kind === 'spoke';
      const L = (spoke ? SIM.spokeLength : SIM.linkLength) * u + a.r + b.r;
      const f = (d - L) * (spoke ? SIM.spokeStrength : SIM.linkStrength) * dt;
      const ux = dx / d;
      const uy = dy / d;
      const wa = b.mass / (a.mass + b.mass);
      const wb = a.mass / (a.mass + b.mass);
      a.vx += ux * f * wa; a.vy += uy * f * wa;
      b.vx -= ux * f * wb; b.vy -= uy * f * wb;
    }

    const cursorOn = pointer && !hoverId && !drag;
    for (const n of live) {
      // Hubs are held to their area anchor; skills feel a faint pull so cross-links can bend clusters
      const [ax, ay] = ANCHORS[n.group] || [0.5, 0.5];
      const k = (n.kind === 'hub' ? SIM.anchorPull : SIM.anchorPull * 0.12) * dt;
      n.vx += (ax * W - n.x) * k;
      n.vy += (ay * H - n.y) * k;

      if (!reduceMotion && drifting && perfTier() !== 'lite') {
        const a = (SIM.drift * 0.04 * dt) / n.mass;
        n.vx += Math.sin(t * n.fx + n.px) * a;
        n.vy += Math.cos(t * n.fy + n.py) * a;
      }

      if (cursorOn) {
        const dx = n.x - pointer.x;
        const dy = n.y - pointer.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        if (d < SIM.cursorRadius) {
          // Quadratic falloff: a lean, not a shove
          const f = ((1 - d / SIM.cursorRadius) ** 2 * SIM.cursorPush * 0.6 * dt) / n.mass;
          n.vx += (dx / d) * f;
          n.vy += (dy / d) * f;
        }
      }
    }

    // Integrate. Friction is per 60fps frame, so raise it to dt to keep glide FPS-independent.
    const fr = Math.pow(SIM.friction, dt);
    for (const n of live) {
      if (isFixed(n)) { n.vx = 0; n.vy = 0; continue; }
      n.vx *= fr; n.vy *= fr;
      const sp = Math.hypot(n.vx, n.vy);
      if (sp > 18) { n.vx *= 18 / sp; n.vy *= 18 / sp; }
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      const m = n.r + 6;
      const mb = n.r + 30; // room for the label under a node
      if (n.x < m) { n.x = m; n.vx = Math.abs(n.vx) * 0.3; }
      if (n.x > W - m) { n.x = W - m; n.vx = -Math.abs(n.vx) * 0.3; }
      if (n.y < m) { n.y = m; n.vy = Math.abs(n.vy) * 0.3; }
      if (n.y > H - mb) { n.y = H - mb; n.vy = -Math.abs(n.vy) * 0.3; }
    }
  }

  function render() {
    for (const n of nodes) {
      if (n.spawned) n.el.style.transform = `translate3d(${f1(n.x - n.r)}px, ${f1(n.y - n.r)}px, 0)`;
    }
    for (const e of edges) {
      e.line.setAttribute('x1', f1(e.a.x)); e.line.setAttribute('y1', f1(e.a.y));
      e.line.setAttribute('x2', f1(e.b.x)); e.line.setAttribute('y2', f1(e.b.y));
    }
  }

  gsap.ticker.add((time) => {
    if (!active) return;
    // deltaRatio normalises every force to 60fps so lag doesn't change the feel (LEARNED)
    step(Math.min(gsap.ticker.deltaRatio(60), 3), time);
    render();
  });

  // ── Highlight: focus + neighbours lit, everything else darkens ──
  function applyHighlight(id) {
    graph.classList.toggle('is-focusing', !!id);
    nodes.forEach((n) => n.el.classList.remove('is-lit', 'is-focus'));
    edges.forEach((e) => e.line.classList.remove('is-lit'));
    if (!id) return;
    const n = byId[id];
    n.el.classList.add('is-lit', 'is-focus');
    n.adj.forEach(({ node, edge }) => {
      if (!node.spawned) return;
      node.el.classList.add('is-lit');
      edge.line.classList.add('is-lit');
    });
  }

  function ripple(n, strength = 1) {
    if (reduceMotion) return;
    gsap.fromTo(n.ripple, { scale: 1, opacity: 0.55 },
      { scale: 1 + 0.8 * strength, opacity: 0, duration: 0.85, ease: 'expo.out', overwrite: true });
  }

  // ── Inspector ──
  function chipHTML(m) {
    const abbr = m.kind === 'hub' ? 'AREA' : m.abbr;
    return `<button type="button" class="skills-chip" data-id="${escapeHTML(m.id)}" data-cursor="INSPECT"><span class="skills-chip-abbr">${escapeHTML(abbr)}</span>${escapeHTML(m.name)}</button>`;
  }

  function inspectorHTML(id) {
    if (!id) {
      return `
        <div class="skills-mask"><div class="skills-mask-inner skills-insp-name skills-insp-name--empty">${EMPTY.title}</div></div>
        <div class="skills-mask"><p class="skills-mask-inner skills-insp-desc">${EMPTY.body}</p></div>
        <div class="skills-mask"><div class="skills-mask-inner skills-insp-stats">${countText}</div></div>`;
    }
    const n = byId[id];
    const hub = n.kind === 'hub';
    // Hub first among a skill's links, so the area always reads first
    const linked = n.adj.map(({ node }) => node).filter((m) => m.spawned)
      .sort((a, b) => (b.kind === 'hub') - (a.kind === 'hub'));
    return `
      <div class="skills-mask"><h4 class="skills-mask-inner skills-insp-name">${escapeHTML(n.name)}</h4></div>
      ${n.description ? `<div class="skills-mask"><p class="skills-mask-inner skills-insp-desc">${escapeHTML(n.description)}</p></div>` : ''}
      <div class="skills-mask"><div class="skills-mask-inner skills-insp-links">
        <span class="skills-insp-links-label">${hub ? 'Members' : 'Linked'} · ${pad2(linked.length)}</span>
        ${linked.map(chipHTML).join('')}
      </div></div>`;
  }

  let shownId;
  let inspTl;
  function showInspector(id) {
    const n = id && byId[id];
    inspArea.textContent = !n ? 'INSPECT // —' : `${n.kind === 'hub' ? 'AREA' : 'INSPECT'} // ${areaById[n.group].name.toUpperCase()}`;
    const locked = !!id && id === lockedId;
    inspState.textContent = locked ? (isMobileLayout() ? 'Pinned' : 'Locked · Esc') : id ? 'Preview' : '';
    inspState.classList.toggle('is-locked', locked);
    if (id === shownId) return;
    shownId = id;

    if (reduceMotion) { inspBody.innerHTML = inspectorHTML(id); return; }
    inspTl?.kill();
    const old = inspBody.querySelectorAll('.skills-mask-inner');
    gsap.killTweensOf(old);
    inspTl = gsap.timeline();
    // Out is short and falls away upward; in rises slower on a heavier curve
    if (old.length) inspTl.to(old, { yPercent: -105, duration: 0.16, ease: 'power2.in', stagger: 0.012 });
    inspTl.add(() => {
      inspBody.innerHTML = inspectorHTML(id);
      gsap.fromTo(inspBody.querySelectorAll('.skills-mask-inner'), { yPercent: 110 },
        { yPercent: 0, duration: 0.62, ease: 'power4.out', stagger: 0.05 });
    });
  }

  function refresh() {
    const id = hoverId ?? lockedId;
    applyHighlight(id);
    nodes.forEach((n) => {
      n.el.classList.toggle('is-locked', n.id === lockedId);
      n.el.setAttribute('aria-pressed', String(n.id === lockedId));
    });
    showInspector(id);
    announceLock();
  }

  // Chips only preview in the graph. Swapping the inspector under the pointer would recreate the Rev 5 hover loop.
  inspBody.addEventListener('pointerover', (e) => {
    const chip = e.target.closest('.skills-chip');
    if (chip) applyHighlight(chip.dataset.id);
  });
  inspBody.addEventListener('pointerout', (e) => {
    const chip = e.target.closest('.skills-chip');
    // Moving between a chip and its own abbr span also fires pointerout; ignore that
    if (chip && e.relatedTarget?.closest?.('.skills-chip') !== chip) applyHighlight(hoverId ?? lockedId);
  });
  inspBody.addEventListener('click', (e) => {
    const chip = e.target.closest('.skills-chip');
    if (!chip) return;
    lockedId = chip.dataset.id;
    hoverId = null;
    ripple(byId[lockedId], 1.2);
    refresh();
  });

  // ── Node interaction: hover pins, click locks, drag rearranges ──
  function hover(n) {
    if (drag || !n.spawned) return;
    if (hoverId && hoverId !== n.id) byId[hoverId].pinned = false;
    hoverId = n.id;
    // Pinned while hovered, so drift and repulsion can't slide it out from under the cursor
    n.pinned = true;
    ripple(n);
    refresh();
  }
  function unhover(n) {
    n.pinned = false;
    if (hoverId === n.id) { hoverId = null; refresh(); }
  }
  function toggleLock(n) {
    lockedId = lockedId === n.id ? null : n.id;
    if (lockedId) ripple(n, 1.3);
    refresh();
  }
  function localPoint(e) {
    const r = graph.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  nodes.forEach((n) => {
    const el = n.el;
    el.addEventListener('pointerenter', () => hover(n));
    el.addEventListener('pointerleave', () => { if (drag?.n !== n) unhover(n); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) hover(n); });
    el.addEventListener('blur', () => unhover(n));
    // Keyboard activation (click with detail 0); pointer clicks are resolved in pointerup
    el.addEventListener('click', (e) => { if (e.detail === 0) toggleLock(n); });

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      const p = localPoint(e);
      drag = { n, sx: e.clientX, sy: e.clientY, ox: p.x - n.x, oy: p.y - n.y, moved: false };
    });
    el.addEventListener('pointermove', (e) => {
      if (drag?.n !== n) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) {
        drag.moved = true;
        n.dragging = true;
        graph.classList.add('is-dragging');
        el.dataset.cursor = 'DRAG';
      }
      if (drag.moved) {
        const p = localPoint(e);
        n.x = Math.max(n.r, Math.min(W - n.r, p.x - drag.ox));
        n.y = Math.max(n.r, Math.min(H - n.r, p.y - drag.oy));
      }
    });
    const endDrag = (e) => {
      if (drag?.n !== n) return;
      const moved = drag.moved;
      drag = null;
      n.dragging = false;
      graph.classList.remove('is-dragging');
      el.dataset.cursor = 'INSPECT';
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (!moved && e.type === 'pointerup') toggleLock(n);
      // Settle the hover state on release: no leave event fires while captured (LEARNED)
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.skills-node');
      if (over !== el) unhover(n);
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  });

  graph.addEventListener('pointermove', (e) => { pointer = localPoint(e); });
  graph.addEventListener('pointerleave', () => { pointer = null; });
  graph.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.skills-node') && lockedId) { lockedId = null; refresh(); }
  });
  // Escape closes only the top layer (design.md): a handled Escape belongs to an
  // overlay or the EDL panel, and an unpin claims it in turn
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !lockedId || e.defaultPrevented) return;
    e.preventDefault();
    lockedId = null;
    refresh();
  });

  // ── Growth: hubs seed, skills burst out along their spokes, cross-links stitch the areas ──
  let grown = false;

  function drawEdge(e, dur, ease) {
    e.line.classList.remove('is-hidden');
    if (reduceMotion) return;
    // pathLength=1 turns the dash into a 0→1 draw regardless of the line's live length
    e.line.setAttribute('pathLength', '1');
    gsap.fromTo(e.line, { attr: { 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 } }, {
      attr: { 'stroke-dashoffset': 0 }, duration: dur, ease,
      onComplete: () => ['pathLength', 'stroke-dasharray', 'stroke-dashoffset'].forEach((a) => e.line.removeAttribute(a))
    });
  }

  function placeHub(h) {
    const [ax, ay] = ANCHORS[h.group] || [0.5, 0.5];
    h.x = ax * W;
    h.y = ay * H;
    h.spawned = true;
    h.el.classList.remove('is-unspawned');
  }

  function spawnHub(h) {
    placeHub(h);
    // The hub lands hard and fast; its name settles in after the circle has landed
    gsap.fromTo(h.body, { scale: 0 }, { scale: 1, duration: 1.1, ease: 'expo.out' });
    gsap.fromTo(h.labelInner, { opacity: 0, y: -4 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.3, ease: 'power3.out' });
    ripple(h, 1.6);
  }

  function spawnSkill(n, i, count) {
    const h = hubs[n.group];
    // Burst outward, fanned evenly, starting from the direction that points away from the field centre
    const away = Math.atan2(h.y - H / 2, h.x - W / 2);
    const ang = away + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const cx = Math.cos(ang);
    const cy = Math.sin(ang);
    n.x = h.x + cx * h.r * 0.7;
    n.y = h.y + cy * h.r * 0.7;
    n.vx = cx * 7;
    n.vy = cy * 7;
    n.spawned = true;
    n.el.classList.remove('is-unspawned');
    drawEdge(n.spoke, 0.6, 'power3.out');
    // Elastic so each bud visibly pops; the label trails so the dot reads first
    gsap.fromTo(n.body, { scale: 0.15 }, { scale: 1, duration: 0.95, ease: 'elastic.out(1, 0.55)' });
    gsap.fromTo(n.labelInner, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.14, ease: 'power2.out' });
  }

  // Reduced motion: no growth; run the sim to rest once and show the settled layout
  function settleInstantly() {
    areas.forEach((a) => {
      const h = hubs[a.id];
      placeHub(h);
      members[a.id].forEach((m, i) => {
        const ang = (i / members[a.id].length) * Math.PI * 2;
        m.x = h.x + Math.cos(ang) * 60;
        m.y = h.y + Math.sin(ang) * 60;
        m.spawned = true;
        m.el.classList.remove('is-unspawned');
      });
    });
    edges.forEach((e) => e.line.classList.remove('is-hidden'));
    for (let i = 0; i < 500; i++) step(1, 0);
    render();
  }

  // Plays once, when the stepper lands on the skills stop
  function play() {
    if (grown) return;
    grown = true;
    measure();
    if (reduceMotion) { settleInstantly(); return; }
    const tl = gsap.timeline();
    areas.forEach((a, i) => tl.call(spawnHub, [hubs[a.id]], i * 0.26));
    let last = 0;
    areas.forEach((a, i) => members[a.id].forEach((m, j, arr) => {
      const at = 0.6 + i * 0.24 + j * 0.09;
      last = Math.max(last, at);
      tl.call(spawnSkill, [m, j, arr.length], at);
    }));
    // The line at the column's foot rises once the hubs are up, and stays
    tl.to(ethosLines, { yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12 }, 0.9);
    // Cross-links wait until every bud is out, then stitch the areas together
    linkEdges.forEach((e, i) => tl.call(drawEdge, [e, 1.0, 'power2.inOut'], last + 0.35 + i * 0.04));
  }

  // The sim only runs while the skills part is on screen
  function setActive(on) {
    active = on;
    if (!on) {
      pointer = null;
      if (hoverId) { byId[hoverId].pinned = false; hoverId = null; refresh(); }
    }
  }

  // About's pause control stops the idle float; friction then settles the nodes,
  // and dragging still works
  function setDrift(on) {
    drifting = on;
  }

  inspBody.innerHTML = inspectorHTML(null);
  return { play, setActive, setDrift, countText };
}
