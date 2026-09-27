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
    link: 'https://www.instagram.com/najaahluthfi/'
  },
  {
    id: 'creative-studio',
    org: 'Studio Collective',
    role: 'Lead Video Editor',
    start: 2023,
    end: 2024,
    link: null
  },
  {
    id: 'production-house',
    org: 'Visual Works Co.',
    role: 'Director of Photography',
    start: 2022,
    end: 2023,
    link: 'https://www.instagram.com/najaahluthfi/'
  },
  {
    id: 'media-lab',
    org: 'Digital Media Lab',
    role: 'Assistant Editor & Colorist',
    start: 2021,
    end: 2022,
    link: null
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
