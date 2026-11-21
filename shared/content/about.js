// Experience and skills content: single source for the About section EDL and Skills cluster.
// Shape is defined in GEMINI.md → API / data contract → Experience, Skill.
// Experience is Najah's real history (2026-10-13), in Najah's chosen order; null = not supplied.
// `works` are a first guess from the project descriptions and `photo`s are stand-in stills (2026-10-15): Najah to confirm/replace.
// A photo is a still's encoded file on R2 (see stills.js), so it goes through mediaUrl(),
// or a crop of a project's poster from npm run media:experience (public/experience/).
import { mediaUrl } from '../media/media-url.js';

export const experience = [
  {
    id: 'reslife-futureworks',
    org: 'TheFutureWorks, Coventry University',
    role: 'Student Ambassador, ResLife',
    start: 2025,
    end: null,
    link: 'https://www.instagram.com/reslife_covuni/',
    description: "Running the accommodation's social media on my own, from the idea to the post: covering events, shooting and editing reels and stories, and making videos about living there.",
    works: ['dart-tournament', 'security-features'],
    photo: mediaUrl('stills/university-reslife-paint-and-sip-1-md.webp')
  },
  {
    id: 'coventry-su',
    org: "Coventry Students' Union",
    role: 'Communications & Insights',
    start: 2025,
    end: null,
    link: 'https://www.instagram.com/covunistudents/',
    description: 'Shooting and editing for the union: event photography, model shoots, commercial content for the Leaf café, study tips, and videos on what the SU does.',
    works: ['su-leaf', 'su-study-tips'],
    photo: '/experience/coventry-su.webp'
  },
  {
    id: 'creative-house',
    org: 'Creative House',
    role: 'Video Editor',
    start: 2026,
    end: 2026,
    link: null,
    description: 'Editing footage the team shot into social cuts, walkthrough tours and cinematic pieces: close to 30 videos in five months.',
    works: ['clarendon-square-premium-tour', 'garrett-drive-walkaround'],
    photo: '/experience/creative-house.webp'
  },
  {
    id: 'french-oven',
    org: 'French Oven, Kerala',
    role: 'Social Media Manager',
    start: 2026,
    end: null,
    link: 'https://www.instagram.com/frenchovenbakes/',
    description: "Shooting, editing and posting all of the café's social content. Started on site in Kerala over the term break and have run it remotely from the UK since.",
    works: ['french-oven-bread'],
    photo: mediaUrl('stills/cafe-generated-image-4-md.webp')
  },
  {
    id: 'cu-societies',
    org: 'AI & Aerospace Societies, CU',
    role: 'Content Creator',
    start: 2026,
    end: null,
    link: null,
    description: 'Covering events for two Coventry University student societies, in reels, stories and posters.',
    works: ['university-aerospace-society-egg-drop-challenge'],
    photo: mediaUrl('stills/university-aerospace-society-egg-drop-challenge-1-md.webp')
  },
  {
    id: 'nss-mes',
    org: 'National Service Scheme (NSS)',
    role: 'Media Convener',
    start: 2023,
    end: 2025,
    link: 'https://www.instagram.com/nss__mes/',
    description: 'Ran media for a volunteering community: the social accounts, posters, and coverage of its events and community work, plus finding ways to get that work in front of more people.',
    works: ['nss-photo'],
    photo: '/experience/nss-mes.webp'
  },
  {
    id: 'mes-school-accounts',
    org: 'MES Higher Secondary School',
    role: 'Content Creator',
    start: 2023,
    end: 2025,
    link: 'https://www.instagram.com/tm.vatta/',
    description: "Making and posting content for my school's account and for class and friend-group pages, three accounts in all.",
    works: ['girls-relay', 'nokte-nokte'],
    photo: '/experience/mes-school-accounts.webp'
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
