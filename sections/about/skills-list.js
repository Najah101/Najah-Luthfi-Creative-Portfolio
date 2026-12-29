// Skills (part 04) on the mobile layout: a list in place of the knowledge graph
// (skills-graph.js), whose names only a pointer could reach. Every icon and name
// stands in its area, and a tap opens what Najah does with that skill under it.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { escapeHTML } from './escape-html.js';

const iconHTML = (icon, abbr) => {
  if (!icon) return `<span class="skills-list-abbr" aria-hidden="true">${escapeHTML(abbr)}</span>`;
  const url = escapeHTML(icon);
  return `<span class="skills-list-icon" aria-hidden="true" style="-webkit-mask-image:url('${url}');mask-image:url('${url}')"></span>`;
};

function rowHTML(skill) {
  const label = `${iconHTML(skill.icon, skill.abbr)}<span class="skills-list-name">${escapeHTML(skill.name)}</span>`;
  // Nothing to open without a description, so it isn't a button
  if (!skill.description) return `<li class="skills-list-item"><div class="skills-list-row">${label}</div></li>`;
  const panelId = `skill-panel-${escapeHTML(skill.id)}`;
  return `
    <li class="skills-list-item">
      <button type="button" class="skills-list-row" aria-expanded="false" aria-controls="${panelId}">
        ${label}<span class="skills-list-mark" aria-hidden="true"></span>
      </button>
      <div class="skills-list-panel" id="${panelId}">
        <div class="skills-list-panel-clip"><p class="skills-list-desc">${escapeHTML(skill.description)}</p></div>
      </div>
    </li>`;
}

export function initSkillsList(stage, { skills, areas }) {
  // The graph's own furniture goes; the closing line under it stays
  stage.querySelectorAll('.skills-graph, .skills-insp-head, .skills-insp-body').forEach((el) => el.remove());
  stage.classList.add('skills-graph-stage--list');

  const list = document.createElement('div');
  list.className = 'skills-list';
  list.innerHTML = areas.map((area) => `
    <section class="skills-list-area">
      <div class="skills-list-head">
        <h4 class="skills-list-title">${escapeHTML(area.name)}</h4>
        ${iconHTML(area.icon, area.name)}
        <p class="skills-list-intro">${escapeHTML(area.description)}</p>
      </div>
      <ul class="skills-list-items" role="list">
        ${skills.filter((s) => s.group === area.id).map(rowHTML).join('')}
      </ul>
    </section>`).join('');
  stage.prepend(list);

  // One open at a time, so the list only ever grows by one description
  let openRow = null;
  function setOpen(row) {
    openRow?.setAttribute('aria-expanded', 'false');
    row?.setAttribute('aria-expanded', 'true');
    openRow = row;
  }
  list.addEventListener('click', (e) => {
    const row = e.target.closest('button.skills-list-row');
    if (row) setOpen(row === openRow ? null : row);
  });
  // The first starts open: it shows what a tap does without a line of instructions
  setOpen(list.querySelector('button.skills-list-row'));

  // Holds room for the tallest description whichever is open, so a tap never changes
  // the page's length: the stops, the rail's marks and the viewfinder are measured
  // from it (about.js measureLayout()). Measured with every panel shut.
  function reserveRoom() {
    list.classList.add('is-measuring');
    list.style.minHeight = '';
    const tallest = Math.max(0, ...[...list.querySelectorAll('.skills-list-desc')].map((d) => d.offsetHeight));
    list.style.minHeight = `${Math.ceil(list.offsetHeight + tallest)}px`;
    list.classList.remove('is-measuring');
  }
  reserveRoom();
  // Before each refresh measures the page: fonts in, screen turned
  ScrollTrigger.addEventListener('refreshInit', reserveRoom);

  // Each area is dealt in as it's reached, once: the part is taller than the screen,
  // so one reveal for all would have played out of sight
  const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-shown');
    seen.unobserve(entry.target);
  }), { rootMargin: '0px 0px -18% 0px' });
  list.querySelectorAll('.skills-list-area').forEach((area) => {
    area.querySelectorAll('.skills-list-item').forEach((item, i) => item.style.setProperty('--i', i));
    seen.observe(area);
  });
}
