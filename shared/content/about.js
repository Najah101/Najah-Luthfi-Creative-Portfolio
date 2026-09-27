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
export const skills = [
  // core: centre row
  { id: 'after-effects', name: 'After Effects', abbr: 'Ae', icon: null, group: 'core' },
  { id: 'premiere-pro', name: 'Premiere Pro', abbr: 'Pr', icon: null, group: 'core' },
  { id: 'photoshop', name: 'Photoshop', abbr: 'Ps', icon: null, group: 'core' },
  { id: 'illustrator', name: 'Illustrator', abbr: 'Ai', icon: null, group: 'core' },
  { id: 'davinci-resolve', name: 'DaVinci Resolve', abbr: 'Da', icon: null, group: 'core' },

  // ai: row above
  { id: 'claude-code', name: 'Claude Code', abbr: 'CC', icon: null, group: 'ai' },
  { id: 'antigravity', name: 'Antigravity', abbr: 'AG', icon: null, group: 'ai' },
  { id: 'claude-design', name: 'Claude Design', abbr: 'CD', icon: null, group: 'ai' },
  { id: 'google-stitch', name: 'Google Stitch', abbr: 'GS', icon: null, group: 'ai' },
  { id: 'notebooklm', name: 'NotebookLM', abbr: 'NL', icon: null, group: 'ai' },
  { id: 'google-ai-studio', name: 'Google AI Studio', abbr: 'AS', icon: null, group: 'ai' },
  { id: 'ai', name: 'Artificial Intelligence', abbr: 'AI', icon: null, group: 'ai' },

  // craft: row below
  { id: 'video-editing', name: 'Video Editing', abbr: 'VE', icon: null, group: 'craft' },
  { id: 'photo-editing', name: 'Photo Editing', abbr: 'PE', icon: null, group: 'craft' },
  { id: 'photography', name: 'Photography', abbr: 'PH', icon: null, group: 'craft' },
  { id: 'cinematography', name: 'Cinematography', abbr: 'CI', icon: null, group: 'craft' },
  { id: 'social-media-management', name: 'Social Media Management', abbr: 'SM', icon: null, group: 'craft' }
];
