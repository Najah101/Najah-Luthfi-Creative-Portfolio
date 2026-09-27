// Experience and skills content: single source for the About section EDL and Skills cluster.
// Shape is defined in GEMINI.md → API / data contract → Experience, Skill.
// Placeholder entries until PLAN.md Phase 7 (real content); null = not supplied yet.

export const experience = [
  {
    id: 'freelance-film',
    org: 'Independent / Freelance',
    role: 'Filmmaker & Editor',
    start: 2024,
    end: null,
    link: 'https://www.instagram.com/najaahluthfi/',
    description: 'Shooting and cutting brand films, music videos and short docs end to end, from the first call sheet to the final grade.'
  },
  {
    id: 'creative-studio',
    org: 'Studio Collective',
    role: 'Lead Video Editor',
    start: 2023,
    end: 2024,
    link: null,
    description: 'Led the edit on campaign spots and social cutdowns, shaping pace and structure with directors and handing off locked cuts to colour and sound.'
  },
  {
    id: 'production-house',
    org: 'Visual Works Co.',
    role: 'Director of Photography',
    start: 2022,
    end: 2023,
    link: 'https://www.instagram.com/najaahluthfi/',
    description: 'Lit and shot commercial and event work, building the look on set so the edit and grade had something to push against.'
  },
  {
    id: 'media-lab',
    org: 'Digital Media Lab',
    role: 'Assistant Editor & Colorist',
    start: 2021,
    end: 2022,
    link: null,
    description: 'Organised footage, synced dailies and prepped timelines for the lead editor, then took first passes at colour on short-form pieces.'
  }
];

// The three hubs of the skills graph, in the order they grow in. Descriptions are Opus drafts.
export const skillAreas = [
  { id: 'core', name: 'Software', icon: '/skills/core.svg',
    description: 'The suite I cut, composite, grade and design in, every day.' },
  { id: 'ai', name: 'AI', icon: '/skills/ai.svg',
    description: 'Tools I direct to research, design and build faster.' },
  { id: 'craft', name: 'Craft', icon: '/skills/craft.svg',
    description: 'The disciplines the tools serve: what I actually make.' }
];

// icon: a single-colour SVG in /public/skills/ (used as a CSS mask); null falls back to abbr.
// description and links are Opus drafts (2026-09-27) for Najah to rewrite.
// links are undirected: each pair is declared once, on one side, and the graph mirrors it.
export const skills = [
  // core
  { id: 'after-effects', name: 'After Effects', abbr: 'Ae', icon: '/skills/after-effects.svg', group: 'core',
    description: 'Motion graphics, compositing, VFX, fast-paced content, time remapping.',
    links: ['video-editing', 'illustrator', 'premiere-pro', 'cinematography'] },
  { id: 'premiere-pro', name: 'Premiere Pro', abbr: 'Pr', icon: '/skills/premiere-pro.svg', group: 'core',
    description: 'Long- and short-form edits: pacing, structure, multicam, sound, social cutdowns.',
    links: ['video-editing', 'social-media-management', 'sound-design', 'color-grading', 'cinematography'] },
  { id: 'photoshop', name: 'Photoshop', abbr: 'Ps', icon: '/skills/photoshop.svg', group: 'core',
    description: 'Retouching, compositing, thumbnails and key art, generative fill.',
    links: ['photo-editing', 'photography', 'social-media-management', 'color-grading', 'illustrator'] },
  { id: 'illustrator', name: 'Illustrator', abbr: 'Ai', icon: '/skills/illustrator.svg', group: 'core',
    description: 'Logos, vector graphics, type and assets built for motion.',
    links: ['claude-design', 'social-media-management'] },
  { id: 'davinci-resolve', name: 'DaVinci Resolve', abbr: 'Da', icon: '/skills/davinci-resolve.svg', group: 'core',
    description: 'Colour grading, look development, node-based correction, conforms.',
    links: ['video-editing', 'cinematography', 'color-grading', 'social-media-management', 'sound-design'] },

  // ai
  { id: 'claude-code', name: 'Claude Code', abbr: 'CC', icon: '/skills/claude-code.svg', group: 'ai',
    description: 'Building tools and sites by directing an AI agent, this portfolio included.',
    links: ['antigravity', 'google-ai-studio', 'claude-design'] },
  { id: 'antigravity', name: 'Antigravity', abbr: 'AG', icon: '/skills/antigravity.svg', group: 'ai',
    description: 'Agent-led front-end builds and rapid prototyping.',
    links: ['notebooklm', 'google-ai-studio', 'claude-design'] },
  { id: 'claude-design', name: 'Claude Design', abbr: 'CD', icon: '/skills/claude-design.svg', group: 'ai',
    description: 'Exploring layouts and visual systems before building them.',
    links: [] },
  { id: 'notebooklm', name: 'NotebookLM', abbr: 'NL', icon: '/skills/notebooklm.svg', group: 'ai',
    description: 'Research, script prep, digesting briefs and references.',
    links: ['google-ai-studio'] },
  { id: 'google-ai-studio', name: 'Google AI Studio', abbr: 'AS', icon: '/skills/google-ai-studio.svg', group: 'ai',
    description: 'Prototyping with Gemini: prompt testing, image and video generation.',
    links: ['photo-editing'] },

  // craft
  { id: 'video-editing', name: 'Video Editing', abbr: 'VE', icon: '/skills/video-editing.svg', group: 'craft',
    description: 'Story, rhythm and structure, from brand films to reels.',
    links: ['cinematography', 'sound-design', 'color-grading', 'social-media-management'] },
  { id: 'color-grading', name: 'Colour Grading', abbr: 'CG', icon: '/skills/color-grading.svg', group: 'craft',
    description: 'Matching, balancing and building looks that set the mood of a piece.',
    links: ['photo-editing', 'cinematography'] },
  { id: 'sound-design', name: 'Sound Design', abbr: 'SD', icon: '/skills/sound-design.svg', group: 'craft',
    description: 'Effects, ambience and mix that give a cut its weight and rhythm.',
    links: ['cinematography'] },
  { id: 'photo-editing', name: 'Photo Editing', abbr: 'PE', icon: '/skills/photo-editing.svg', group: 'craft',
    description: 'Consistent grading and retouching across whole shoots.',
    links: ['social-media-management', 'photography'] },
  { id: 'photography', name: 'Photography', abbr: 'PH', icon: '/skills/photography.svg', group: 'craft',
    description: 'Portrait, event and product stills, natural light and flash.',
    links: ['social-media-management'] },
  { id: 'cinematography', name: 'Cinematography', abbr: 'CI', icon: '/skills/cinematography.svg', group: 'craft',
    description: 'Framing, light and camera movement that give the edit something to cut.',
    links: [] },
  { id: 'social-media-management', name: 'Social Media Management', abbr: 'SM', icon: '/skills/social-media-management.svg', group: 'craft',
    description: 'Content planning, formats and posting cadence built around short-form video.',
    links: [] }
];
