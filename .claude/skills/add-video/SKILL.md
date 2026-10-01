---
name: add-video
description: Add one of Najah's videos to the portfolio, or publish the batch. Use when Najah pastes a video file path (usually in works/) with details such as title, a rough description, year, role, software, categories, Instagram link or views; says "add video", "new video", "next video" or "update <video>"; or says "publish" / "publish videos". Encodes it, turns the rough description into clean, unslopped copy, writes its projects.js entry, checks the build and commits. Publishing uploads pending files to R2 and pushes.
---

# Add a video to the portfolio

Najah pastes a file path and describes the video. You do everything else. Read GEMINI.md's `Project` contract once per session; this skill follows it.

Only these files change per video: `shared/content/projects.js`, `public/posters/<id>.webp`, `progress.md`. Anything else a video seems to need (a new filter category, a 9:16 detail layout) is flagged to Najah, not done.

## A. Add one video

### 1. Read the input

- **Path:** strip surrounding quotes. An absolute Windows path inside the repo becomes repo-relative with forward slashes (`C:\Coding\Najah Luthfi Creative Portfolio\works\My Film.mp4` → `works/My Film.mp4`). A path outside the repo works as-is, but suggest moving the master into `works/` so `media:poster <id> <sec>` can find it later.
- **Details** arrive in free form. Map them to fields:

| Field | Type | Notes |
|---|---|---|
| `title` | string | As Najah writes it. |
| `year` | number \| null | |
| `role` | string \| null | What Najah did: `'Director, Editor'`. |
| `tools` | string[] | Software, full product names: `'Premiere Pro'`, `'DaVinci Resolve'`, `'After Effects'`. |
| `description` | string \| null | Najah types it rough; you write the final text (step 2a). 1–2 sentences, ~240 chars max. |
| `categories` | string[] | Only the View All filters (step 2). |
| `featured` | boolean | Default `false` unless Najah says carousel/featured. |
| `instagramUrl` | string \| null | Post or reel URL. Drop tracking params (`?igsh=…`, `?utm_…`). |
| `instagramViews` | number \| null | Store the raw number: "124k" → `124000`, "1.2M" → `1200000`. |
| loop start / length | seconds | Optional `--from` / `--length` for the hover loop. Default: 10% in, 8 s. |

Anything not given stays `null` / `[]`; the detail view hides empty rows. Don't block on missing fields and don't invent any.

### 2. Validate before encoding

1. `ffprobe -v error -show_entries format=duration -of csv=p=0 "<path>"` reads the file. If it fails, stop and say so.
2. **Categories:** read the current filters from `index.html` (`#view-all-works` `.filter-pill[data-filter]`, today: University, Commercial, Cafe, Shortform, Cinematic, Clothing). Match case-insensitively to those spellings. A category not on the list → ask Najah: pick an existing one, or flag that a new pill is needed (view layer).
3. **Description:** write it per step 2a.
4. **Instagram URL** must match `https://www.instagram.com/(p|reel|reels)/<code>/`. Otherwise ask.
5. **Featured:** count `featured: true` in `projects.js`. Only the first 5 fill the carousel; if this would be the 6th or later, say so and ask which one it should replace.

### 2a. Write the description

Najah types the description loosely, in their own words: typos, missing punctuation, notes rather than sentences. Turn it into the final copy for the detail view.

1. **Keep the facts, add none.** Use only what Najah said: who it was for, what it is, what was done, where, the result. Never invent clients, numbers, awards, gear, intentions or feelings. If something is unclear (a name, a place, who did what), ask instead of guessing.
2. **Fix the language.** Correct grammar, spelling and punctuation. Use British English, which the rest of the site uses ("colour", "organise"). Keep Najah's word choices and point of view: first person only if Najah wrote in first person, otherwise write about the piece. Keep proper names exactly as given.
3. **Fit the space.** 1–2 sentences, about 240 characters at most. If the notes hold more, keep the most specific facts and tell Najah what was left out.
4. **Unslop it.** Read `~/.claude/skills/unslop/SKILL.md` (Najah's user skill) and apply every rule to the description. The ones that matter most for portfolio copy:
   - no em dashes (use periods or commas),
   - none of the AI vocabulary ("showcase", "vibrant", "testament", "captivating", "seamless", "elevate"),
   - no "-ing" tails ("…, highlighting the brand's spirit"),
   - no "not just X, but Y", and no forced groups of three,
   - say what the film shows or did, not how it feels.

   If that file is missing, apply the rules above and say so in the report.
5. **Show it.** Print the final description in the report next to Najah's original. Commit it as written. If Najah wants changes, edit the entry and make a new `chore(content): update <title> video` commit rather than amending.

### 3. Pick the id

Slug the title: lowercase, ASCII, words joined by `-` (`"SU Leaf"` → `su-leaf`). It must be unique among real entries in `projects.js`. If the title matches an existing real entry (e.g. SU Leaf), this is an **update**: keep its id and position.

### 4. Encode

Run in the background (about 40 s per minute of footage):

```
npm run media:encode -- <id> "<path>" [--from <s>] [--length <s>]
```

Take `durationSec` and `aspect` from the printed "Set these on" block. The script also writes the poster and records the master in `media/sources.json`.

### 5. Write the entry

Re-read `shared/content/projects.js` right before editing (LEARNED: never write a file back from memory). Edit with the Edit tool only, never PowerShell redirection.

- **New video:** replace the **first placeholder** (an entry whose `id` starts with `project-` and whose `videoUrl` is `null`) in place, so display order stays stable. If none are left, append before the closing `];`.
- **Update:** replace that entry in place.
- Never change other real entries.

Real entries are multi-line, in this field order:

```js
  {
    id: 'su-leaf',
    title: 'SU Leaf',
    year: 2025,
    role: 'Director, Editor',
    tools: ['Premiere Pro', 'DaVinci Resolve'],
    description: 'One or two sentences in Najah\'s words.',
    instagramUrl: 'https://www.instagram.com/reel/ABC123/',
    instagramViews: 124000,
    durationSec: 60,
    categories: ['University', 'Commercial'],
    aspect: '16:9',
    featured: true,
    videoUrl: 'videos/su-leaf.mp4',
    previewUrl: 'videos/su-leaf-preview.mp4',
    posterUrl: '/posters/su-leaf.webp',
  },
```

Escape `'` in strings.

### 6. Check

1. Shape check:
   ```
   node --input-type=module -e "import('./shared/content/projects.js').then(({projects})=>{const keys=['id','title','year','role','tools','description','instagramUrl','instagramViews','durationSec','categories','aspect','featured','videoUrl','previewUrl','posterUrl'];const ids=new Set();for(const p of projects){for(const k of keys)if(!(k in p))throw new Error(p.id+' missing '+k);if(ids.has(p.id))throw new Error('duplicate '+p.id);ids.add(p.id)}console.log('ok',projects.length)})"
   ```
2. `npm run build` passes.

### 7. Commit

Stage only `shared/content/projects.js` and `public/posters/<id>.webp` (never `.mp4`, `media/` is gitignored anyway). Commit `chore(content): add <title> video` (or `update <title> video`), ending with the attribution trailer. **Don't push.**

### 8. Log and report

Append one line to `progress.md` with the Edit tool: `YYYY-MM-DD | opus | add-video: <title> (<id>, <duration> s, <aspect>) | committed, not published`.

Reply briefly:
- id, duration, aspect, loop start, file sizes
- the description: Najah's original, then the final text
- fields left empty (so Najah can send them later)
- videos waiting to publish: `npm run -s media:upload -- --pending --dry-run`
- custom poster later: `npm run media:poster -- <id> "<image>"` (JPG/PNG/TIFF), or `<seconds>` for another frame

Then wait for the next video.

## B. Publish ("publish", "publish videos", "push it live")

1. `npx wrangler whoami`. If not logged in, or R2 isn't set up, walk Najah through it and stop:
   1. Cloudflare → R2 → create bucket `najah-luthfi-media`.
   2. Bucket → Settings → Custom domain (the domain must be on Cloudflare DNS).
   3. `npx wrangler login` (Najah runs it; it opens a browser).
   4. Netlify → Site configuration → Environment variables: `VITE_MEDIA_BASE_URL=https://<that domain>`.
2. `npm run media:upload -- --pending`. It records each finished file in `media/uploaded.json`, so a failed batch resumes.
3. Show what's about to deploy (`git log origin/main..HEAD --oneline`), get Najah's yes, then `git push`. Netlify deploys from `main`.
4. Log one line in `progress.md`.

## C. All videos added

When Najah says that's all of them, offer to delete the leftover placeholder entries (`project-*` with `videoUrl: null`). It's part of PLAN.md Phase 7. Delete them only after a yes.
