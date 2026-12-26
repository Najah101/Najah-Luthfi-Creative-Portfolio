---
name: add-video
description: Add one of Najah's videos to the portfolio, or publish the batch. Use when Najah pastes a video file path (usually in works/) with details such as title, a rough description, year, role, software, categories, Instagram link or views; says "add video", "new video", "next video" or "update <video>"; or says "publish" / "publish videos". Turns the rough description into clean, unslopped copy, shows Najah everything it has and what's missing, and only after Najah confirms encodes it, writes its projects.js entry, checks the build and commits. Publishing uploads pending files to R2 and pushes.
---

# Add a video to the portfolio

Najah pastes a file path and describes the video. You do everything else, but nothing is encoded, written or committed until Najah confirms the draft (step 4). Read GEMINI.md's `Project` contract once per session; this skill follows it.

Only these files change per video: `shared/content/projects.js`, `public/posters/<id>.webp`, `progress.md`. Anything else a video seems to need (a new filter category, a 9:16 detail layout) is flagged to Najah, not done.

## A. Add one video

### 1. Read the input

- **Path:** strip surrounding quotes. An absolute Windows path inside the repo becomes repo-relative with forward slashes (`C:\Coding\Najah Luthfi Creative Portfolio\works\My Film.mp4` → `works/My Film.mp4`). A path outside the repo works as-is, but suggest moving the master into `works/` so `media:poster <id> <sec>` can find it later.
- **Details** arrive in free form. Map them to fields:

| Field | Type | Notes |
|---|---|---|
| `title` | string | As Najah writes it. If none is given, you choose it (step 1a). Never the raw file name. |
| `year` | number \| null | As Najah says. If not given, read it from the file (step 2.1) and mark it as a guess. |
| `role` | string \| null | What Najah did: `'Director, Editor'`. |
| `tools` | string[] | Software, full product names: `'Premiere Pro'`, `'DaVinci Resolve'`, `'After Effects'`. |
| `description` | string \| null | Najah types it rough; you write the final text (step 2a). 1–2 sentences, ~240 chars max. |
| `categories` | string[] | Only the View All filters (step 2). |
| `featured` | boolean | Default `false` unless Najah says carousel/featured. |
| `instagramUrl` | string \| null | Post or reel URL. Drop tracking params (`?igsh=…`, `?utm_…`). |
| `instagramViews` | number \| null | Store the raw number: "124k" → `124000`, "1.2M" → `1200000`. |
| loop start / length | seconds | Optional `--from` / `--length` for the hover loop. Default: 10% in, 8 s. |

Anything not given stays `null` / `[]`; the detail view hides empty rows. Don't block on missing fields and don't invent any.

### 1a. Choose the title

Master files carry working names: `SU Leaf v2.mp4`, `003_cafe_final_export.mp4`, `Sequence 01.mp4`. The site shows a proper title instead.

1. **Najah gave a title:** use it exactly.
2. **Otherwise clean the file name:** drop the extension and every working marker: versions (`v2`, `V03`, `ver2`), counters (`003`, `01_`, `(1)`), and words like `final`, `export`, `render`, `edit`, `draft`, `master`, `copy`, `new`, dates, resolutions (`1080p`, `4K`), codecs and aspect tags (`H264`, `9x16`, `vertical`). Turn `_` and `-` into spaces, then title-case, keeping acronyms and brand spellings (`SU`, `iPhone`).
3. **If nothing meaningful is left** (`Sequence 01`, `IMG_0042`, `C0012`), or the cleaned name doesn't match what the description says the video is, name it from Najah's details: the client, brand, event or subject, in 1–4 words (`Kopi Senja`, `SU Open Day`). Use only names Najah mentioned; if there's none to go on, ask.
4. Keep it short and plain. No taglines, no colons with subtitles, no words like "Film" or "Video" unless they're part of the real name.

Report the chosen title next to the file name so Najah can rename it. A rename later is an update (section A, same id unless Najah asks for a new one).

### 2. Validate before encoding

1. `ffprobe -v error -select_streams v:0 -show_entries stream=width,height:format=duration:format_tags=creation_time -of default=nw=1 "<path>"` reads the file. If it fails, stop and say so. Round the duration and take the aspect from width/height (taller than wide = `'9:16'`) for the draft; the encode in step 5 has the final values. If Najah gave no year, use the year of `creation_time`, or failing that the file's modified date (`stat -c %y "<path>"`). Both are when the file was exported, which can be later than the shoot, so mark the year **(my guess, from the file's date)** in step 4. A year Najah typed always wins.
2. **Categories:** read the current filters from `index.html` (`#view-all-works` `.filter-pill[data-filter]`, today: University, Commercial, Cafe, Shortform, Cinematic, Clothing, Personal, Travel, Property). Match case-insensitively to those spellings. If Najah named none, suggest the ones that fit and mark them as your guess. A category not on the list → raise it in step 4: pick an existing one, or flag that a new pill is needed (view layer).
3. **Description:** write it per step 2a.
4. **Instagram URL** must match `https://www.instagram.com/(p|reel|reels)/<code>/`. Otherwise raise it in step 4.
5. **Featured:** count `featured: true` among real entries in `projects.js`. Only the first 5 fill the carousel; if this would be the 6th or later, raise it in step 4 and ask which one it should replace.

Collect every question for step 4. Don't stop to ask one at a time.

### 2a. Write the description

Najah types the description loosely, in their own words: typos, missing punctuation, notes rather than sentences. Turn it into the final copy for the detail view.

1. **Keep the facts, add none.** Use only what Najah said: who it was for, what it is, what was done, where, the result. Never invent clients, numbers, awards, gear, intentions or feelings. If something is unclear (a name, a place, who did what), put the question in step 4 instead of guessing.
2. **Fix the language.** Correct grammar, spelling and punctuation. Use British English, which the rest of the site uses ("colour", "organise"). Keep Najah's word choices and point of view: first person only if Najah wrote in first person, otherwise write about the piece. Keep proper names exactly as given.
3. **Fit the space.** 1–2 sentences, about 240 characters at most. If the notes hold more, keep the most specific facts and tell Najah what was left out.
4. **Unslop it.** Read `~/.claude/skills/unslop/SKILL.md` (Najah's user skill) and apply every rule to the description. The ones that matter most for portfolio copy:
   - no em dashes (use periods or commas),
   - none of the AI vocabulary ("showcase", "vibrant", "testament", "captivating", "seamless", "elevate"),
   - no "-ing" tails ("…, highlighting the brand's spirit"),
   - no "not just X, but Y", and no forced groups of three,
   - say what the film shows or did, not how it feels.

   If that file is missing, apply the rules above and say so in the report.
5. **Show it** in step 4, next to Najah's original. Najah may rewrite it or ask for changes; the confirmed text is what gets committed.

### 3. Pick the id

Slug the final title from step 1a, never the file name: lowercase, ASCII, words joined by `-` (`"SU Leaf"` → `su-leaf`, not `su-leaf-v2`). It must be unique among real entries in `projects.js`. If the title matches an existing real entry (e.g. SU Leaf), this is an **update**: keep its id and position.

### 4. Confirm with Najah

Stop here and show the draft. Nothing has been encoded or written yet. Reply in this shape:

**What I've got**
- File: `<file name>` → title **<title>** (yours / my choice), id `<id>`
- Duration ~<n> s, aspect <aspect> (from ffprobe)
- Role, software, year, categories, featured, Instagram link, views, hover loop start: one line each, with the value
- Mark every value you inferred rather than read in Najah's message as **(my guess)**, and say what it's based on ("shot by me" → Videographer). Write out any expansion you made (`Cov Uni` → Coventry University).

**Description**
- Yours: the rough text, verbatim
- Mine: the final text, with its character count
- Anything from the notes left out to fit the space

**Missing**
- Every field still `null` / `[]`, as a short list (year, views, …). They can stay empty; say so.

**Questions**
- Every open question from steps 1a–2a (unknown category, bad URL, 6th featured, unclear name). Leave this out if there are none.

End with: "Confirm, or tell me what to change." Then wait.

When Najah replies:
- **Changes or missing info:** apply them, and show the draft again only if something you wrote changes (title, description, a guess). For a small fill-in like a year or view count, take it and go on.
- **Confirmed** ("yes", "ok", "go", "looks good"): go to step 5. Confirmation covers this video only. Each new video gets its own draft.

### 5. Encode

Run in the background (about 40 s per minute of footage):

```
npm run media:encode -- <id> "<path>" [--from <s>] [--length <s>]
```

Take `durationSec` and `aspect` from the printed "Set these on" block. The script also writes the poster and records the master in `media/sources.json`.

If the encode's duration or aspect differs from the draft, use the encode's values and mention it in the report.

### 6. Write the entry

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

### 7. Check

1. Shape check:
   ```
   node --input-type=module -e "import('./shared/content/projects.js').then(({projects})=>{const keys=['id','title','year','role','tools','description','instagramUrl','instagramViews','durationSec','categories','aspect','featured','videoUrl','previewUrl','posterUrl'];const ids=new Set();for(const p of projects){for(const k of keys)if(!(k in p))throw new Error(p.id+' missing '+k);if(ids.has(p.id))throw new Error('duplicate '+p.id);ids.add(p.id)}console.log('ok',projects.length)})"
   ```
2. `npm run build` passes.

### 8. Log and commit

Append one line to `progress.md` with the Edit tool (never shell redirection or `printf >>`): `YYYY-MM-DD | opus | add-video: <title> (<id>, <duration> s, <aspect>) | committed, not published`.

Stage only `shared/content/projects.js`, `public/posters/<id>.webp` and `progress.md` (never `.mp4`, `media/` is gitignored anyway). Commit `chore(content): add <title> video` (or `update <title> video`), ending with the attribution trailer. **Don't push.**

### 9. Report

Najah already saw the content in step 4, so keep this short:
- commit hash, file sizes, loop start
- anything that changed since the confirmed draft (duration/aspect from the encode)
- videos waiting to publish: `npm run -s media:upload -- --pending --dry-run`
- poster frames: `npm run posters` opens the poster picker (one frame for 16:9; three for 9:16, which also makes the tile's three-frame strip). Until then a 9:16 tile crops the single poster. Or `npm run media:poster -- <id> "<image>"` (JPG/PNG/TIFF) for an image of Najah's own

Then wait for the next video.

## B. Publish ("publish", "publish videos", "push it live")

1. `npx wrangler whoami`. If not logged in, or R2 isn't set up, walk Najah through it and stop:
   1. Cloudflare → R2 → create bucket `najah-luthfi-media`.
   2. Bucket → Settings → Custom domain (the domain must be on Cloudflare DNS).
   3. `npx wrangler login` (Najah runs it; it opens a browser).
   4. Cloudflare → Workers & Pages → najah-luthfi-portfolio → Settings → Build → Variables: `VITE_MEDIA_BASE_URL=https://<that domain>` (a build variable, not a runtime one).
2. `npm run media:upload -- --pending`. It sends new or re-encoded videos and stills (from `npm run media:stills`) and records each finished file in `media/uploaded.json` by its R2 key, so a failed batch resumes.
3. Show what's about to deploy (`git log origin/main..HEAD --oneline`), get Najah's yes, then `git push`. Cloudflare Workers Builds deploys from `main`.
4. Log one line in `progress.md`.

## C. All videos added

When Najah says that's all of them, offer to delete the leftover placeholder entries (`project-*` with `videoUrl: null`). It's part of PLAN.md Phase 7. Delete them only after a yes.
