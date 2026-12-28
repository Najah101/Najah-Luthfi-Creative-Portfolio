// A video's tile on the page: the desktop carousel's and the mobile film list's
// alike. The section's CSS gives it its size and shape; its data-* fields are what
// the detail view reads (GEMINI.md, open-video-detail).
import { projectDetailData } from '../../shared/content/projects.js';
import { createProjectMedia } from '../../shared/media/video-playback.js';

// `media`: createProjectMedia's options
export function createVideoTile(project, media) {
  const item = document.createElement('div');
  item.className = 'video-item';
  Object.assign(item.dataset, projectDetailData(project));
  item.dataset.cursor = 'VIEW';
  item.setAttribute('role', 'button');
  item.setAttribute('aria-label', `Open ${project.title}`);

  if (project.videoUrl) {
    item.appendChild(createProjectMedia(project, media));
  } else {
    const placeholder = document.createElement('span');
    placeholder.className = 'video-placeholder';
    placeholder.textContent = `${project.title} Video`;
    item.appendChild(placeholder);
  }
  return item;
}

// A click, tap, Enter or Space on any tile in `container`
export function onTileSelect(container, select) {
  container.addEventListener('click', (e) => {
    const item = e.target.closest('.video-item');
    if (item) select(item);
  });
  container.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const item = e.target.closest('.video-item');
    if (!item) return;
    e.preventDefault();
    select(item);
  });
}

// `ids`: what the detail view's arrows page through (missing = the featured videos)
export function openVideoDetail(item, ids) {
  window.dispatchEvent(new CustomEvent('open-video-detail', { detail: { item, ids } }));
}
