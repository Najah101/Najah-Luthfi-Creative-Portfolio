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

// icon: null until Najah supplies the files in /public/skills/; abbr is the placeholder.
// description and links are Opus drafts (2026-09-27) for Najah to rewrite.
// links are undirected: each pair is declared once, on one side, and the graph mirrors it.
export const skills = [
  // core
  { id: 'after-effects', name: 'After Effects', abbr: 'Ae', icon: null, group: 'core',
    description: 'Motion graphics, compositing, VFX, fast-paced content, time remapping.',
    links: ['video-editing', 'photoshop', 'illustrator'] },
  { id: 'premiere-pro', name: 'Premiere Pro', abbr: 'Pr', icon: null, group: 'core',
    description: 'Long- and short-form edits: pacing, structure, multicam, sound, social cutdowns.',
    links: ['video-editing', 'after-effects', 'davinci-resolve', 'social-media-management'] },
  { id: 'photoshop', name: 'Photoshop', abbr: 'Ps', icon: null, group: 'core',
    description: 'Retouching, compositing, thumbnails and key art, generative fill.',
    links: ['photo-editing', 'illustrator', 'photography'] },
  { id: 'illustrator', name: 'Illustrator', abbr: 'Ai', icon: null, group: 'core',
    description: 'Logos, vector graphics, type and assets built for motion.',
    links: ['claude-design'] },
  { id: 'davinci-resolve', name: 'DaVinci Resolve', abbr: 'Da', icon: null, group: 'core',
    description: 'Colour grading, look development, node-based correction, conforms.',
    links: ['video-editing', 'cinematography'] },

  // ai
  { id: 'claude-code', name: 'Claude Code', abbr: 'CC', icon: null, group: 'ai',
    description: 'Building tools and sites by directing an AI agent, this portfolio included.',
    links: ['antigravity', 'google-ai-studio', 'claude-design'] },
  { id: 'antigravity', name: 'Antigravity', abbr: 'AG', icon: null, group: 'ai',
    description: 'Agent-led front-end builds and rapid prototyping.',
    links: ['google-stitch'] },
  { id: 'claude-design', name: 'Claude Design', abbr: 'CD', icon: null, group: 'ai',
    description: 'Exploring layouts and visual systems before building them.',
    links: ['google-stitch'] },
  { id: 'google-stitch', name: 'Google Stitch', abbr: 'GS', icon: null, group: 'ai',
    description: 'Fast UI mock-ups and interface ideas.',
    links: [] },
  { id: 'notebooklm', name: 'NotebookLM', abbr: 'NL', icon: null, group: 'ai',
    description: 'Research, script prep, digesting briefs and references.',
    links: ['ai', 'social-media-management'] },
  { id: 'google-ai-studio', name: 'Google AI Studio', abbr: 'AS', icon: null, group: 'ai',
    description: 'Prototyping with Gemini: prompt testing, image and video generation.',
    links: ['ai'] },
  { id: 'ai', name: 'Artificial Intelligence', abbr: 'AI', icon: null, group: 'ai',
    description: 'Folding generative tools into real production: ideation, clean-up, speed.',
    links: ['claude-code', 'photo-editing'] },

  // craft
  { id: 'video-editing', name: 'Video Editing', abbr: 'VE', icon: null, group: 'craft',
    description: 'Story, rhythm and structure, from brand films to reels.',
    links: ['cinematography'] },
  { id: 'photo-editing', name: 'Photo Editing', abbr: 'PE', icon: null, group: 'craft',
    description: 'Consistent grading and retouching across whole shoots.',
    links: ['social-media-management'] },
  { id: 'photography', name: 'Photography', abbr: 'PH', icon: null, group: 'craft',
    description: 'Portrait, event and product stills, natural light and flash.',
    links: ['photo-editing', 'cinematography'] },
  { id: 'cinematography', name: 'Cinematography', abbr: 'CI', icon: null, group: 'craft',
    description: 'Framing, light and camera movement that give the edit something to cut.',
    links: [] },
  { id: 'social-media-management', name: 'Social Media Management', abbr: 'SM', icon: null, group: 'craft',
    description: 'Content planning, formats and posting cadence built around short-form video.',
    links: [] }
];
