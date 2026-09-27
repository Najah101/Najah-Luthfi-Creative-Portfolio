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

export const skills = [
  { id: 'premiere', name: 'Premiere Pro', abbr: 'Pr', icon: null },
  { id: 'after-effects', name: 'After Effects', abbr: 'Ae', icon: null },
  { id: 'davinci', name: 'DaVinci Resolve', abbr: 'Dr', icon: null },
  { id: 'colour-grading', name: 'Colour Grading', abbr: null, icon: 'colour-grading' },
  { id: 'sound-design', name: 'Sound Design', abbr: null, icon: 'sound-design' },
  { id: 'photoshop', name: 'Photoshop', abbr: 'Ps', icon: null },
  { id: 'illustrator', name: 'Illustrator', abbr: 'Ai', icon: null },
  { id: 'cinematography', name: 'Cinematography', abbr: 'Cin', icon: null }
];
