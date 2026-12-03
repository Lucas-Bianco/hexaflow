# HexaFlow v3 site (Phase 1)

Eleventy 3 (Nunjucks) project that builds plain HTML, one stylesheet and one script. Local only: nothing is
committed or hosted until Lucas says so.

## Run it

```
npm install
npm run dev      # http://localhost:8081, rebuilds on save
npm run build    # writes _site/
```

GitHub Pages later (project path /hexaflow/): build with the prefix, every link, stylesheet, script and frame path follows it.

```
PowerShell:  $env:PATH_PREFIX="/hexaflow/"; npm run build
Git Bash:    MSYS_NO_PATHCONV=1 PATH_PREFIX=/hexaflow/ npm run build
```

Default build is at the root (`/`). All links go through Eleventy's `url` filter; JavaScript reads the base from
`<body data-base>`.

## Structure

```
.eleventy.js              config, filters (nodash, copyfix, paras, person, neighbors, pad2)
scripts/convert-data.mjs  one-time v2 data.js -> JSON converter (read-only on v2-react)
scripts/verify.cjs        Playwright checks (see Verification)
src/_data/                global data (see below)
src/_includes/components.njk   macros
src/_includes/layouts/    base.njk (head, tabs, main, pager, footer), stub.njk (placeholder pages)
src/_includes/partials/   header.njk (tabs), pager.njk, footer.njk
src/assets/css/style.css  the ONE stylesheet (tokens, components, page sections), no inline styles anywhere
src/assets/js/main.js     the ONE script (small modules)
src/assets/images|models  copied from v2-react/public (copied, never moved)
src/*.njk                 13 pages; index, journey, drop-testing, team are full; the rest use layouts/stub.njk
proof/                    screenshots from the Playwright run
```

### Data (`src/_data`)
- `team.json`, `journey.json`, `dropTests.json`, `substrates.json`, `parts.json`, `bom.json`, `sources.json`:
  v2 `src/data/*.js` converted exactly (every field and value). Files with several exports keep them as keys
  (`team.team`, `team.teamMeta`, `substrates.matrix`, `parts.parts`, `bom.pumpSpecs`, `sources.sources`, ...).
  Paths inside the data are still v2's (`/images/...`); templates prefix `/assets`.
- `site.json`: the four tab groups and 13 pages (id, label, file), project start (September 2025).
- `dropRuns.js`: the four runs from `dropTests.json`, with `available` checked against the files on disk. A run
  without its 18 frames shows a disabled tab and a marked slot; add the files, rebuild, it lights up.
- `people.js`: Meet the Team fields per person (`photo`, `learned`, `hardest`, `proudest`, `next`, `link`, `note`),
  all `null` until each person sends theirs.
- `placeholders.json`: drop video, Glenn and ASGSR dates, other later assets.

## Components (`src/_includes/components.njk`, styled in style.css)
Import with `{% from "components.njk" import figure, slot %}`.

| Macro | What it makes |
|---|---|
| `figure(src, alt, w, h, label, caption, credit, marks, seed, ...)` | Photo, "Fig. n" caption, credit, develops in colour once; optional pen marks |
| `marked(marks, seed, photo, inline, manual)` (call block) | Pen-mark host: self-drawing SVG circle, arrow, underline, handwritten label |
| `penword(text, marks)` | Inline pen-marked word |
| `sidenote(label)` (call block) | Margin note on wide screens, inline on phones |
| `datatable(n, caption, heads, rows)` | Numbered data table |
| `slot(name, about, right, extra)` | Note slot "[Name: ...]" for a person's own words |
| `assetslot(text)` | Dashed marked slot for a missing file |
| `stamp(text)` | Build-log date stamp in the handwriting face |
| `counter(value, dp, unit, label, note, marks)` | Number that counts up once |
| `hl(text)` | Highlighter sweep |
| `since(label)` | "Since September 2025" with the month count added by JS (static text without JS) |
| `ink()` | Hand-drawn current-tab underline |

`main.js` modules: tabs (centres the current phone tab, closes the All pages sheet), project length, reveal
(highlighter and photo develop), pen marks, counters, Home capillary figure, Journey chapter story, Drop Testing
ladder, frame scrub, capillary rise. Everything finishes instantly under `prefers-reduced-motion`.

## Tabs
Groups: Story (Home, Mission, Design Journey), Science (Biomimicry & Geometry, Substrates, Aeroponics, AI Vision &
Control), Hardware (The Nanolab, CAD & Drawings, Drop Testing), People (Meet the Team, Gallery, Sources & Credits).
Desktop: group tabs plus a second row of page tabs; the current tab has a hand-drawn underline that draws in
(CSS, works without JS). Phone (700px and below): one scrollable strip with the current tab centred, plus an "All
pages" sheet built on `<details>`. Previous / Next at the bottom of every page follows the same order. To change
the tabs edit `src/_data/site.json`.

## Adding a page
Copy a stub from `src/`, add its id/label/file to `site.json`, rebuild.

## Verification
Dev server running, then (Windows): `PLAYWRIGHT_BROWSERS_PATH="C:\Lucas's Jarvis\tools\playwright\browsers" node scripts/verify.cjs`.
Checks 13 pages at 1440 and 390 for no console errors, no failed requests, no horizontal scroll; tab navigation;
pager chain; no "Led by" credits on Drop Testing; no-JS fallbacks; reduced motion. Screenshots go to `proof/`.

## Phase 2 (built)
Science pages: geometry, substrates, aeroponics, ai-control. Check with `node scripts/verify-phase2.cjs` (dev server on 8081). New main.js modules: skin-to-print slider, capillary explorer, tiling tool, decision matrix, grate stepper, water-path cutaway, board hotspots, control-loop stepper. `html:not(.js) .js-only` hides widgets that need JS; every page has a plain table or list fallback.

## Phase 3 (built): Meet the Team, Gallery, CAD & Drawings, Mission, Sources & Credits
Check with `node scripts/verify-phase3.cjs` (dev server on 8081; it also checks that no template has a `led()` call or "Led by" text and that `leads.js` is gone).

### Meet the Team: the one file Lucas edits is `src/_data/people.js`
Each person has these fields. `null` shows a clearly marked slot; fill it in and rebuild.

| Field | What it is |
|---|---|
| `photo`, `photoAlt` | Their own photo, e.g. `"/images/team/aidan.jpg"` (put the file in `src/assets/images/team/`), and one plain sentence describing it |
| `learned`, `hardest`, `proudest` | "In my own words": what they learned on HexaFlow, the hardest moment, what they are proudest of. Plain text; a blank line starts a new paragraph |
| `next` | Optional: what is next (college or career) |
| `link` | Optional, one link they choose: `{ label: "LinkedIn", url: "https://..." }` (https only) |
| `groupPos` | Where they stand in the group photo as `{ x: 0-100, y: 0-100 }`, percent of the photo's width and height. The tappable photo is off until these are set (nobody is guessed). Each person's name chip enables as soon as that person has a position |

**No credits that rank people.** Per Lucas (2026-11-25) the site has no "Led by" lines, no per-person credit counts and no "Follow their work" feature (crediting one lead made teammates who did a lot look like they did little). Meet the Team shows each person's real team role title only. Do not add credits back.

**Group photo:** `src/assets/images/team-fdr.jpg` (the five at the NASA HUNCH Final Design Review, 2000x1500). Path, size, alt and caption live in `team.json` `teamMeta` (`photo`, `photoW`, `photoH`, `photoAlt`, `photoCaption`). `groupPos` percentages are of that photo. `home-team.jpg` stays in `assets/images` but is unused. Home now opens on the project (dyed water on the TDC, `drop-test-1.jpg`), not on a team photo; the team appears in Home section 5.

### Gallery: `src/_data/gallery.js`
Every v2 photo and caption. `process` marks working documents for the Process filter, `date` (`"YYYY-MM"`) makes the Month filter appear once two months exist, `check` marks a caption that does not match its photo. Thumbnails come from `python scripts/gallery-thumbs.py` (needs Pillow; reads copies in `src/assets/images`, writes `images/gallery/` and `_data/galleryDims.json`). HEIC files with no `-web.jpg` copy are skipped and shown as a slot.

### CAD & Drawings: `src/_data/cad.js`
Built from `parts.json`, the 14 drawing sheet images, the files present in `src/assets/cad-files/` (copied from v1's published `cad-files`; the two over 10 MB are left out and shown as slots) and `previousVersions.json` (file names, sizes and dates only; regenerate with `node scripts/parse-previous-versions.mjs "<Previous Versions folder>"`; the CAD files themselves are not copied).

## Phase 4a (built): The Nanolab
`npm run build` bundles `scripts/3d/nanolab-viewer.js` plus three.js (from `node_modules`, no CDN) into one ES module `src/assets/js/nanolab3d.js`
(`npm run build:3d` does only that; rerun it after editing the viewer). main.js loads it with `import()` only when the viewer scrolls near (not on data-saver or 2g/3g: a button instead).
Data: `src/_data/nanolab.js` (every part, tree, needs, BOM, glTF node map). Page: `src/nanolab.njk` and `src/_includes/nanolab-macros.njk`. Check: `node scripts/verify-phase4a.cjs` (dev server on 8081; software WebGL flags are in the script).
Renders (4b): drop `assets/renders/<part-id>/hero.webp` and `turntable/00.webp..35.webp`, rebuild; the card switches from the marked slot to the turntable.

## Not built yet (Phase 4+)
Journey timeline strip, filters and before/after sliders; the Blender renders on The Nanolab; real Meet the Team text and individual photos; drop video.
