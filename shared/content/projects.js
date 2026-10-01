// Video projects: single source for the videos carousel and the View All grid.
// Shape is defined in GEMINI.md → API / data contract → Project.
// Placeholder entries until PLAN.md Phase 7 (real content); null = not supplied yet.
// To add a video: npm run media:encode -- <id> "works/<master>.mp4", paste the
// printed values into its entry, fill in the words, then npm run media:upload -- <id>.

export const projects = [
  { id: 'su-leaf',    title: 'SU Leaf',    year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 60,  categories: ['University', 'Commercial'], aspect: '16:9', featured: true,  videoUrl: 'videos/su-leaf.mp4', previewUrl: 'videos/su-leaf-preview.mp4', posterUrl: '/posters/su-leaf.webp' },
  {
    id: 'pizza-night',
    title: 'Pizza Night',
    year: 2025,
    role: 'Videographer, Editor',
    tools: ['DaVinci Resolve'],
    description: 'A reel for a make-your-own pizza event in Coventry University student accommodation, made as the ResLife ambassador. It is inspired by the Quicksilver slow-motion scene in X-Men.',
    instagramUrl: 'https://www.instagram.com/reel/DVlf0LwDN8N/',
    instagramViews: null,
    durationSec: 68,
    categories: ['University', 'Shortform'],
    aspect: '9:16',
    featured: false,
    videoUrl: 'videos/pizza-night.mp4',
    previewUrl: 'videos/pizza-night-preview.mp4',
    posterUrl: '/posters/pizza-night.webp',
  },
  {
    id: 'bishop-gate-open-day',
    title: 'Bishop Gate Open Day',
    year: 2026,
    role: 'Videographer, Editor',
    tools: ['DaVinci Resolve'],
    description: 'An open day video for Bishop Gate, a Coventry University accommodation. The camera follows the main subject as they tour the building and explain it.',
    instagramUrl: 'https://www.instagram.com/reel/DWOw18xjJIG/',
    instagramViews: null,
    durationSec: 276,
    categories: ['University'],
    aspect: '9:16',
    featured: false,
    videoUrl: 'videos/bishop-gate-open-day.mp4',
    previewUrl: 'videos/bishop-gate-open-day-preview.mp4',
    posterUrl: '/posters/bishop-gate-open-day.webp',
  },
  {
    id: '4th-gen-bentley-continental-gt',
    title: '4th Gen Bentley Continental GT',
    year: 2024,
    role: 'Editor',
    tools: ['After Effects'],
    description: 'A fast-paced edit of the Bentley Continental GT, cut to the beats of the music. It was not made for the brand.',
    instagramUrl: null,
    instagramViews: null,
    durationSec: 6,
    categories: ['Shortform', 'Commercial'],
    aspect: '9:16',
    featured: false,
    videoUrl: 'videos/4th-gen-bentley-continental-gt.mp4',
    previewUrl: 'videos/4th-gen-bentley-continental-gt-preview.mp4',
    posterUrl: '/posters/4th-gen-bentley-continental-gt.webp',
  },
  {
    id: '4th-gen-bentley-continental-gt-cinematic',
    title: '4th Gen Bentley Continental GT Cinematic',
    year: 2024,
    role: 'Editor',
    tools: ['After Effects'],
    description: 'A slow-paced cinematic edit of the Bentley Continental GT. It was not made for the brand.',
    instagramUrl: null,
    instagramViews: null,
    durationSec: 30,
    categories: ['Cinematic', 'Commercial'],
    aspect: '16:9',
    featured: true,
    videoUrl: 'videos/4th-gen-bentley-continental-gt-cinematic.mp4',
    previewUrl: 'videos/4th-gen-bentley-continental-gt-cinematic-preview.mp4',
    posterUrl: '/posters/4th-gen-bentley-continental-gt-cinematic.webp',
  },
  {
    id: 'safer-students-bedroom',
    title: 'Safer Students Bedroom',
    year: 2026,
    role: 'Videographer, Editor',
    tools: ['After Effects'],
    description: 'A video for Coventry University student accommodation, made as the ResLife student ambassador. The camera moves around a bedroom with added 3D elements, and a mouse clicks objects to show safety information, like an interactive website.',
    instagramUrl: null,
    instagramViews: null,
    durationSec: 18,
    categories: ['University', 'Shortform'],
    aspect: '16:9',
    featured: false,
    videoUrl: 'videos/safer-students-bedroom.mp4',
    previewUrl: 'videos/safer-students-bedroom-preview.mp4',
    posterUrl: '/posters/safer-students-bedroom.webp',
  },
  {
    id: 'safer-students-kitchen',
    title: 'Safer Students Kitchen',
    year: 2026,
    role: 'Videographer, Editor',
    tools: ['After Effects'],
    description: 'A video for Coventry University student accommodation, made as the ResLife student ambassador. The camera moves around a kitchen with added 3D elements, and a mouse clicks objects to show safety information, like an interactive website.',
    instagramUrl: null,
    instagramViews: null,
    durationSec: 21,
    categories: ['University', 'Shortform'],
    aspect: '16:9',
    featured: false,
    videoUrl: 'videos/safer-students-kitchen.mp4',
    previewUrl: 'videos/safer-students-kitchen-preview.mp4',
    posterUrl: '/posters/safer-students-kitchen.webp',
  },
  { id: 'project-8',  title: 'Project 8',  year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 60,  categories: ['Commercial'],               aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-9',  title: 'Project 9',  year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 110, categories: ['Clothing'],                 aspect: '9:16', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-10', title: 'Project 10', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 180, categories: ['University', 'Cinematic'],  aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-11', title: 'Project 11', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 25,  categories: ['Commercial', 'Cafe'],       aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-12', title: 'Project 12', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 10,  categories: ['Shortform'],                aspect: '9:16', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-13', title: 'Project 13', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 300, categories: ['Cinematic', 'Clothing'],    aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-14', title: 'Project 14', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 55,  categories: ['Cafe'],                     aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-15', title: 'Project 15', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 20,  categories: ['University', 'Shortform'],  aspect: '9:16', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-16', title: 'Project 16', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 75,  categories: ['Commercial'],               aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-17', title: 'Project 17', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 95,  categories: ['Clothing'],                 aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-18', title: 'Project 18', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 40,  categories: ['Cafe', 'Shortform'],        aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-19', title: 'Project 19', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 210, categories: ['Cinematic'],                aspect: '9:16', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
  { id: 'project-20', title: 'Project 20', year: null, role: null, tools: [], description: null, instagramUrl: null, instagramViews: null, durationSec: 150, categories: ['University', 'Commercial'], aspect: '16:9', featured: false, videoUrl: null, previewUrl: null, posterUrl: null },
];

// The data-* values a video tile carries for the detail overlay (GEMINI.md →
// open-video-detail). Empty fields are left out so the overlay hides their rows.
export function projectDetailData(project) {
  const data = {
    title: project.title,
    duration: String(project.durationSec),
    categories: project.categories.join(','),
    aspect: project.aspect,
  };
  if (project.year) data.year = String(project.year);
  if (project.role) data.role = project.role;
  if (project.tools.length) data.tools = project.tools.join(', ');
  if (project.description) data.description = project.description;
  if (project.instagramUrl) data.instagramUrl = project.instagramUrl;
  if (project.instagramViews) data.instagramViews = String(project.instagramViews);
  return data;
}
