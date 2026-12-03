# CONTENT-CHECK: nothing from the current site is lost (Phase 1 pages)

Sources: `v2-react/src/pages/Home.jsx`, `Journey.jsx`, `DropTesting.jsx` and the data they import (`team.js`,
`journey.js`, `dropTests.js`), carried over from `examples/d-journal/CONTENT-CHECK.md`.
Locations: H = `src/index.njk` (index.html), J = `src/journey.njk` (journey.html), D = `src/drop-testing.njk`
(drop-testing.html). Shared pieces: `src/_includes/` (tabs, pager, footer), `src/_data/*.json`.
"[~]" = present, wording lightly changed (reason in the last sections). "[x]" = present verbatim apart from dashes.
"Data" = now read from `src/_data` instead of being typed in the template.

The Science pages (Geometry, Substrates, Aeroponics, AI Vision & Control) are checked in the Phase 2 section at the end.
Phase 3 pages (Meet the Team, Gallery, CAD & Drawings, Mission, Sources) are checked in the last section. Only The Nanolab is still a Phase 1 placeholder. Their v2 content is not lost: all v2 data is
in `src/_data/*.json` unchanged, and each placeholder lists what it will keep. Their content check happens when each
page is built.

## Home.jsx -> index.njk

| Source item | Where now |
|---|---|
| Hero tag: Tri-County RVTHS, NASA HUNCH, location | [x] H opening label (data: `team.teamMeta`) |
| H1 "Growing plants in microgravity, the way a thorny devil drinks" | [x] H opening h1 |
| "Water that climbs in free-fall." | [x] H opening tagline (highlighter) |
| Hero paragraph (lizard, 9 free-fall drops, 14.7 mm, 2U nanolab) | [x] H opening dek |
| CTAs "Read the mission", "See the drop tests" | [x] H opening buttons, now linking to mission.html and drop-testing.html |
| "The Assembly" caption "Every channel is SLA-printed resin, 0.48 mm wide, holding 10.12 mL when saturated" | [~] H section 4 headline. The 3D exploded viewer (Three.js) is the Phase 3 Nanolab page; `enclosure-1.jpg` stands in with a pointer to The Nanolab |
| About: "About the Project", "What is HexaFlow?", three paragraphs | [x] H section 1 |
| Constraints aside (five rows) | [x] H Table 1 |
| Stats 2.2 s, 14.7 mm, 0.48 mm, 10.12 mL with labels and notes | [x] H section 3 (count up) |
| Team: heading, subtitle, photo, alt, five names and roles | [x] H opening, section 5 (data: `team.json`); names link to team.html#name |
| Journey teaser "From a lizard to a nanolab" + three moments + "Read the full journey" links | [~] H section 6, lede changed (see below); titles come from `journey.json` |
| Final CTA "Watch water climb where gravity can't." + buttons | [x] H closing band (links to nanolab.html, sources.html) |
| New in v3 | Start here path (three links), sidenote, Led by links to Meet the Team |

## Journey.jsx -> journey.njk

| Source item | Where now |
|---|---|
| Hero eyebrow, H1, intro paragraph | [x] J opening |
| "The spine of the project" + heading + intro | [~] J story intro: heading is now "Eleven chapters, since September 2025" (month count computed) |
| Nine entries (date, tag, title from `journey.json`; body text) | [x] J chapters 1 to 9 (data: date, tag, title; body paragraphs split and de-dashed as in d-journal) |
| Entry 6 six prototyping bullets | [x] J chapter 6 slip |
| Phase slips (Problem, Ideation, Design, Build, Test, Iterate): all paragraphs, constraints table, experts list, verdicts table, carrier board, caught at assembly, four counters | [x] J chapter slips |
| Images used in `journey.js` and the d-journal stage photos | [x] J stage (same as d-journal) |
| "Failures we kept" and four learnings | [x] J closing page |
| Closing paragraph | [~] J closing page, "Seven months" replaced by "Since September 2025" |
| "Who led what" table | [x] J closing page, rows 10 to 12 added |
| New in v3 | Chapter 10 (Aug 2026, NASA Glenn drops) and 11 (Dec 2026, ASGSR), see below |

### Extended timeline (new, facts only from data or the approved spec)
- Chapter 10, Aug 2026: text assembled from `dropTests.json` (three drops at the 2.2-Second Drop Tower, the three run
  narratives, ZGRF is separate). Month from the spec. Marked **TODO Lucas: exact dates**.
- Chapter 11, Dec 2026, ASGSR: only the month and the name from the spec. Marked **TODO Lucas** for what is
  presented, the date and the full name. No "Led by" assigned.

## DropTesting.jsx and dropTests.js -> drop-testing.njk

| Source item | Where now |
|---|---|
| location, H1, hero paragraph, chips (3 drops, 2.2 s, 14 ft ~0.9 s) | [x] D hero (data: `dropTests`) |
| Facility section, two paragraphs, ZGRF callout, six facts | [x] D section 1 (facts from data) |
| Ladder of approximations (intro + four steps) | [x] D section 1 (data: `microgravityLadder`, de-dashed, one wording fix) |
| "The three drops" heading + intro | [x] D section 2 |
| Run scrubber, four runs with labels and narratives | [x] D scrub: Dry run, Drop 1, Drop 2, Drop 3, all with 18 frames from `v2-react/public/images/drop/*` (data: `dropRuns.js` checks files exist; a missing run shows a disabled tab and a marked slot) |
| Three drop narratives, baseline caption | [x] D section 2.1 |
| Results paragraph, six counters, capillary rise figure, 13-row table | [x] D section 3 (table values from `dropTests.stats`) |
| Methodology (3 paragraphs) and six-item facts | [x] D section 4 (paragraphs from data) |
| Footage caption, video, three photos with captions | [x] D section 5; video is a marked slot (`placeholders.json`) because `/video/drop-test.mp4` is not in v2 or the assets |
| footnote, dataNote | [x] D section 6 (data) |
| dropTests.stats, methodology, microgravityLadder, footnote, dataNote, photos, runs | [x] all used |

## team.js
Names and roles: [x] H section 5 and `team.html` (one section per person, anchors `#aidan` ... `#lucas`).
School, program, location, subtitle, photo, alt: [x] H opening, team.html opening.

## Wording changes (all deliberate, facts unchanged)
- Em dashes became commas, colons or periods (a `nodash` filter for data text, hand edits elsewhere).
- Ladder step 02 "a 1 g result, not a failure:" now "a 1 g result rather than a failure:".
- Journey chapter 8 "isn't just an anchor; it's part of" now "anchors the plant and is part of".
- "Nine months" (Home teaser) and "Seven months" (Journey): now "Since September 2025", with the month count
  computed on the page and a static fallback without JS.
- Data titles: "Drop, measure, repeat, nine times" (comma instead of the em dash).

## Source oddities carried over, not fixed (ask Lucas)
- Home says "fifteen drops" (six plus nine on the local rig) and "Nine free-fall drops"; Drop Testing says three
  Glenn drops. Each is labelled with its basis. Fifteen plus three Glenn drops is not stated anywhere.
- Journey still says the team is "traveling to Ohio to test" (v2 text from before the Aug 2026 drops), now followed by
  the new chapter 10.
- Drop 2 and dry-run frames: v2 has them in `public/images/drop/second-run` and `dry-runs`, so they are live here.
  The spec said Lucas would send them later; confirm these are the right ones.
- `journey.js` images `substrate-1.jpg` (a placeholder) and `aeroponics-1.jpg` (HEIF, browsers cannot show it) are
  not used; real photos replace them as in d-journal.


---

# CONTENT-CHECK, Phase 2: the four Science pages

Sources: `v2-react/src/pages/Geometry.jsx`, `Substrates.jsx`, `Aeroponics.jsx`, `AiControl.jsx` and the data they use
(`parts`, `substrates`, `bom`, now in `src/_data/*.json`).
Locations: G = `src/geometry.njk`, S = `src/substrates.njk`, A = `src/aeroponics.njk`, AI = `src/ai-control.njk`.
"[x]" = present verbatim apart from dashes. "[~]" = present, wording changed (reason given). "[new]" = not in v2.
Built the same way as Phase 1: data read from `src/_data`, every em dash removed, no "not X but Y" phrasing, no inline styles.

## Geometry.jsx -> geometry.njk

| v2 item | Where now |
|---|---|
| Hero tag "Design", H1, hero paragraph | [x] G opening (tag reads "Science, Design") |
| Biomimicry: "Inspired by the Thorny Devil Lizard" and its four paragraphs (Moloch horridus, Sabrina found it on asknature.org, SLA resin and polar adhesion, only the dome is SLA, body is FDM) | [x] G section 1 |
| Thorny devil photo, alt and caption (Wikimedia Commons) | [~] The Wikimedia file no longer exists on Commons (the v2 thumbnail URL returns an error and the file page is missing), so it could not be reused. Fig. 1 is the skin micrograph figure from the study (`geometry-1.jpg`) with pen marks, and a marked slot asks for a licensed whole-animal photo. The Media Credits entry stays in Sources |
| "Water That Climbs in Free Fall" section, intro paragraph ("Scroll the page and the water rises...") | [~] G section 2, intro rewritten because the scroll-scrubbed demo is replaced by the interactive explorer (the scrolling capillary figure stays on Home and Drop Testing). The three real numbers (14.7 mm, 10.12 mL, 0.48 mm) and "No pump, no gravity required" are kept; "on the local 14-foot rig" added to match Home |
| CapillaryRiseDemo (scroll-scrubbed) | [~] Replaced by the capillary rise explorer (G section 2, Fig. 3) |
| Four StatCounters: 14.7 mm, 10.12 mL, 0.48 mm, 9 drops | [x] G section 2 counters, notes as on Home ("Suite B, 14-ft local rig") |
| Capacity and pump paragraph (10.12 mL, 10.1155, 1 mL/min, 100 mL/min, 8.63 mL, 5.18 s) | [x] G section 2 |
| "Why Hexagons" intro (terrific, peer teams) | [~] G section 3. "Hexagons are not an aesthetic choice. They are the shape that..." became "Hexagons were chosen for what they do: they are the shape that..." (banned "not X, it's Y" pattern) |
| Four rationale cards 01 to 04 | [x] G section 3 numbered list. Card 04 "The copy is literal, not metaphorical" became "The copy is literal" |
| Channel Geometry block: five values and the paragraph | [x] G section 3 "Channel geometry" and paragraph |
| "From a Lizard to a Printed Part", TDC paragraph (22 Oct 2025, "miraculously well", TDC, V2) | [x] G section 4, with a 22 Oct 2025 date stamp |
| PartViewerSlot for TDC (model file "coming soon", image `cad-3.jpg`) | [~] The 3D model moves to The Nanolab; a link points there. v2's `cad-3.jpg` is actually a photo of the black enclosure shell, not the TDC, so Fig. 4 uses `project-4.jpg` (dome on a printed frame) instead |
| "The Channels in Print" two photos (`geometry-1`, `geometry-2`) | [x] G section 1 (Fig. 1, 2a), section 4 (Fig. 6). v2 labelled `geometry-1.jpg` "TDC hex channel top-down view" but it is the lizard skin micrograph, so captions say what the photo shows. `project-15.jpg` (printed dome from above) added as Fig. 5 |
| Eight Technical Specifications cards | [x] G Table 3 |
| Source note (ResearchGate, asknature.org) | [x] G section 4 note box |
| New | Skin-to-printed-dome slider (Fig. 2), "why hexagons" tiling tool (Table 2), capillary rise explorer (Fig. 3, Table 1), Led by credits, note slots |

## Substrates.jsx and substrates.js -> substrates.njk

| v2 item | Where now |
|---|---|
| Hero tag, H1 "Choosing a substrate that holds up in microgravity", hero paragraph | [x] S opening |
| October test: heading, two paragraphs, eight sample cards with outcome labels, Conclusion | [x] S section 1 (Table 1 lists all eight samples with the team's result words, failed rows struck through; conclusion in a callout). The v2 paragraph and the Conclusion overlap and both are kept |
| Decision matrix: heading, intro paragraph (three criteria, data keys mapped from the original criteria) | [x] S section 2 |
| Matrix rows (four substrates, three scores, total) and star note "highest scoring substrate; all four selected for further testing" | [x] S Table 2 (real scores, never change) and the caption under it. The v2 star glyph is written as words |
| DecisionMatrix component with per-substrate verdict line | [~] The verdict lines (v2 `VERDICTS`) sit under each substrate name in Table 2. The re-sorting weights widget is new |
| Chosen rationale cards (Rockwool, Clay Pebbles notes) | [x] S "Chosen" |
| Rejected section, intro and the two notes (Illite, Pine Bark) | [x] S section 3. v2 called them "quotes"; the page says "notes" |
| Grate iteration: heading, intro, five attempts (name and result), parallel note | [x] S section 4 stepper (one attempt at a time with JS, all five listed without JS). "What came next" is only the name of the next attempt, no new facts; Mrs. Magas stays in the Final result |
| February 9 2026: heading, paragraph, Takeaway | [~] S section 5. "The substrate is not just an anchor. It is part of the water-delivery path." became "The substrate anchors the stem and is also part of the water-delivery path." (same fix as Journey) |
| Microgravity test: procedure (four steps), result | [x] S section 6. "Passed" checkmark written as the word |
| Covers: heading, paragraph, four covers (role, name, description), sensor-cutout tradeoff | [x] S section 7 |
| Cover photos (8) and substrate test photos (8) | [~] S section 8 and inline figures. Captions rewritten from what each photo shows, because v2's captions do not match the photos (see "v2 image problems"). Nothing dropped except the placeholder |
| New | Weight sliders and "our choice" marker, grate stepper, Led by credits, note slots, Fig. 2 team scoring sheet |

## Aeroponics.jsx -> aeroponics.njk

| v2 item | Where now |
|---|---|
| Hero tag "Biology", H1, hero paragraph | [x] A opening |
| Why Aeroponic Over Hydroponic: three paragraphs, 98% counter (LettUs Grow), Root-Zone Oxygen box, Modular Reservoir box | [x] A section 1, with a 22 Oct 2025 stamp |
| Alternatives Considered, and Rejected (four cards) | [x] A Table 1 |
| How It Mists: paragraph, WaterPathDiagram (scroll-scrubbed SVG, five stages) | [~] A section 2. Intro sentence "Scroll through the diagram" changed to the new controls. The diagram is redrawn as the pen cutaway, with the same five stages and the same labels (50 mL reservoir, VEX fittings, heat-sealed, injector, TDC hex channels 0.48 mm capillary, root zone misted) |
| Four benefit cards (Dry Roots, Suspended, Accelerated, None) | [x] A section 2 facts row |
| AI-Driven Watering, Plant Clips and the Inversion Test | [x] A section 2 two columns |
| Pump Specifications: intro, drop-test and long-term cards (rate, speed, target, AI, sensors), correction paragraph | [x] A section 3 (cards, Table 2 side by side, paragraph). Cells with no figure in v2 say "no figure given" |
| Water-Subsystem Parts: paragraph, Water Injector and Pump Adapter viewers | [~] A section 4: role, description, mounts-to, CAD file names, drawing name, CAD image. The 3D viewer is on The Nanolab; file downloads come with CAD & Drawings |
| Build and Verification: paragraph and four photos | [x] A section 5. Captions rewritten from what the photos show (see "v2 image problems") |
| Suitable Crops (suitable, not suitable) | [x] A section 6 |
| Space Aeroponics Programs (China, Sierra Space) | [x] A section 6 |
| Works Cited list of eight names | [x] A section 6, with a link to Sources |
| New | Animated water-path cutaway with pen labels, drop test and long-term toggle, Led by credits, note slots |

## AiControl.jsx -> ai-control.njk

| v2 item | Where now |
|---|---|
| Hero tag "Automation", H1, hero paragraph | [x] AI opening |
| Four key numbers (1080p, 130 deg, 153 mm, 47 mm) | [x] AI "Key numbers" counters |
| Vision: two paragraphs, three cards (Pi Zero 2W, InoMaker, two extra modules), photo `ai-2.jpg` and caption | [x] AI section 1 (paragraphs, Table 1, Fig. 1). The Camera + LED Module row comes from the CAD part data and is new |
| Sensors: intro and seven sensor cards (BME680, Adafruit 4026 with source link, Atlas pH, TDS, ADS1115, BS170, NeoPixel) | [x] AI section 2 Table 2 |
| Control loop: paragraph, three scroll-staged steps (Sense, Decide, Actuate), FeedbackLoop diagram | [x] AI section 3. The three steps are in the list beside the diagram (the sense step is split into two so each box of the diagram has a step); the diagram steps through one cycle |
| Dual configuration modes (two cards), pump specs strip (three values) | [x] AI section 3 |
| Carrier board: paragraph, four features, photo `ai-1.jpg` | [x] AI section 4 (features list, the layout with hotspots, `ai-3.jpg` added) |
| Web interface: paragraph, Development and version control, GitHub link, six UI features, screenshot `ui-1.jpg` | [~] AI section 5. "Version control was a day-one decision, not an afterthought" became "Version control was a day-one decision". The screenshot slot is a marked placeholder because `ui-1.jpg` is a GitHub logo, not a dashboard (see "v2 image problems") |
| Hardware photos (`ai-1`, `ai-2`, `ai-3`) | [x] Figs 1, 3 and 4 |
| Electronics subsystem part viewers (HexaFlow PCB, USB-B Camera Clip) | [~] AI section 6 spec entries (3D viewers are on The Nanolab). PCB entry uses the board layout image because v2 has no image for it |
| New | Board hotspots (8), loop stepper, Led by credits, note slots |

## "Led by" credits on these pages (existing mapping reused, new guesses marked)

| Where | Credit | Basis |
|---|---|---|
| G sections 1 to 4 | Nate, Water Movement Lead (lizard found by Sabrina) | Existing: Journey chapter 03 |
| S sections 1 to 3, 5, 6 | Sabrina | Existing: Journey chapters 05 and 08 |
| S section 4 (grates) and 7 (covers) | Sabrina | **GUESS.** Journey does not say who led the grate or covers. Team to confirm |
| A section 1 (the pivot) | Sabrina, Substrate Lead | Existing: the 22 Oct pivot is in Journey chapter 05 |
| A modular reservoir note | Maddie | **GUESS.** Journey chapter 06 (Maddie, modularity) says the reservoir became removable |
| A sections 2 to 5 (water path, pumps, water parts, verification) | Nate | Existing role (Water Movement Lead, Journey chapter 07). Section 6 crops: Sabrina, **GUESS** |
| AI sections 1 to 6 | Aidan, Hardware Lead | Existing: Journey chapter 09. Web interface section is a **GUESS** (the GitHub repo is under Aidan's name) |

## Things placed by eye (Lucas: confirm or move)

Board hotspots, AI section 4. Coordinates are pixels of `ai-1.jpg` (460 x 433); the identities are read from the layout's own silkscreen text.

| # | Where on the layout | Says | Reading |
|---|---|---|---|
| 1 | Bottom row, x 0 to 365, y 335 to 423 | Camera ports USB2 to USB5 | Four USB footprints labelled USB2 to USB5; ties to v2's "4-camera USB hub" |
| 2 | x 162 to 238, y 78 to 157 | USB1, "Pi USB In" | Silkscreen text; ties to "Raspberry Pi integration via USB Type B and a standard USB port" |
| 3 | x 366 to 400, y 56 to 322 | P1 long pin header | Two-column header labelled P1. **Role is my guess** (looks like a Pi-sized header); text only says its size |
| 4 | x 198 to 320, y 6 to 66 | H1 breakouts | Reads "GND x3, 3v3, 5v x2, SDA x3 / ... SCL x3" |
| 5 | x 136 to 164, y 6 to 30 | A0 to A3 | Four analog labels; linked to the ADS1115 because v2 says direct ADC is on the board. **Mapping is my guess** |
| 6 | x 34 to 134, y 8 to 66 | H2 and H3 | Labels "Pump Out" (GPIO 16) and "NeoPixel DOUT". The NeoPixel GPIO number is hidden under another label, so only GPIO 16 is quoted. Which header goes with which label is a guess |
| 7 | x 418 to 454, y 28 to 68 | Q1 BS170 | Silkscreen text; v2 says it switches the pump and lighting loads |
| 8 | x 84 to 350, y 138 to 332 | LED1 to LED8, hexagon | Eight "WS2812B-2020" parts. Whether they are the NeoPixel lighting in v2's parts list is left open on the page |

Pen marks (all drawn on real photos, positions by eye): Geometry Fig. 1 (two circles on the skin micrographs, arrow to the hexagon diagram), Fig. 4 (circle on the dome), Fig. 5 (circle on the lattice); Substrates Fig. 1 (arrow "pine bark", copied from Journey) and Fig. 3 (circle on the sprout); Aeroponics Fig. 2 (circle on the kale in the clips) and Fig. 3 (circle on the hanging sprout); AI Fig. 1 (circle on the Pi Zero 2W and the four USB ports) and Fig. 4 (circle on the eight LEDs, arrow to the pin rows).

## New or changed numbers and constants (nothing here is a team measurement)

- Jurin explorer constants: surface tension 0.0728 N/m, density 998 kg/m3, g = 9.81 m/s2, water at 20 C. Textbook values, labelled as such on the page.
- Contact angle default **30 degrees is my assumption**, stated openly on the page as "assumed, not measured". The team has not measured the printed resin's contact angle. Question for Nate: what angle would you use?
- The model treats a channel as a round tube of radius width/2 (the real channels are hexagonal). The page says so.
- Worked values (Table 1 on Geometry): 85.9 mm at 0.30 mm, 53.7 mm at 0.48 mm, 25.8 mm at 1.00 mm, at 1 g and 30 degrees. 0 g is described in words ("no limit in the model").
- "Why hexagons" tool: tile area, gap and wall per channel are computed from geometry (area 1 per channel): circles on a grid 1.273 tile area (21.5% gap), circles packed closest 1.103 (9.3%), squares wall 2.000, hexagons wall 1.861 (6.9% less than squares, 47.5% less than circles). Table is filled by the same formulas in the browser and written statically for no-JS.
- Matrix weights: "our choice" = all three criteria weighted 1 (the team's totals of 13, 12, 12, 11 are plain sums). This is how I read the team's matrix; confirm.
- The matrix criteria names: microgravity = Feasibility in Microgravity, containment = System Compatibility, growth = Modularity, read from the notes in `substrates.json` (for example Rockwool: SC 5, FIM 3, Mod 5 equals containment 5, microgravity 3, growth 5).

## v2 image problems found (Lucas: decide)

| Image | v2 said | What the file shows | What I did |
|---|---|---|---|
| Thorny devil photo (Wikimedia URL) | whole lizard | file deleted from Commons | slot for a licensed photo |
| `geometry-1.jpg` | TDC hex channel top-down | lizard skin micrographs and hexagon diagram | used as the lizard skin figure |
| `cad-3.jpg` (TDC viewer image) | TDC Assembly V2 | black enclosure shell | not used for the TDC; `project-4.jpg` instead |
| `substrate-1.jpg` | sample 1 | pink gradient placeholder | not used |
| `substrate-2.jpg` | sample 2 | the team's scoring spreadsheet | Fig. 2 on Substrates |
| `substrate-3.jpg` | sample 3 | HEIC file, browsers cannot show it; shows the assembly held upside down | converted to `substrate-3-web.jpg`, used for the inversion test |
| `substrate-4/5/6/8.jpg` | samples 4, 5, 6, 8 | prototypes (clay under grate, rockwool in plate) | used where they match; captions say what is shown |
| `cover-1..8.jpg` | named per substrate cover | CAD plates, grates and rockwool, not matching the names | neutral captions in the Substrates photo band |
| `aeroponics-1/2/3.jpg` | kale in clips, root system, reservoir | HEIC (browsers cannot show them); show kale in the TDC, the TDC upside down, the TDC in a hand | converted to `aeroponics-1/2/3-web.jpg` (originals untouched) with captions from the content |
| `aeroponics-4.jpg` | inversion test with kale retained | clear pouch with a fitting (looks like the reservoir) | caption says so |
| `ui-1.jpg` | HexaFlow UI dashboard screenshot | a GitHub logo (transparent PNG) | not used; marked slot for a real screenshot |

## Questions for Lucas

1. Contact angle for the explorer (default 30 degrees, assumed). Nate, or a number from a source?
2. Who led the grate, the covers, the crops and the UI dashboard? (guesses above)
3. Confirm the matrix "our choice" reading (equal weights) and the criteria mapping.
4. Board hotspots: confirm roles for P1 and the A0 to A3 mapping, and give the NeoPixel GPIO number and the purpose of the eight WS2812B LEDs.
5. Which photo belongs to which grate attempt (Sabrina)? The stepper has a marked photo slot for each.
6. A licensed whole-animal thorny devil photo (or permission to download one) and a real dashboard screenshot.
7. Geometry Table 3 and the channel-geometry block carry v2's numbers as they are: side-to-side 4.24 mm with side length 2.54 mm do not agree geometrically (a regular hexagon with side 2.54 mm is 4.40 mm across the flats). Left as in v2; worth checking against the CAD.
8. The "Glenn, 5.18 s" pump correction paragraph is kept twice (Aeroponics, Geometry sidenote). Fine, or trim?


---

# Phase 3: Meet the Team, Gallery, CAD & Drawings, Mission, Sources & Credits

Sources: `v2-react/src/pages/Gallery.jsx`, `Cad.jsx`, `Mission.jsx`, `Sources.jsx` and the data they import (`parts.js`, `sources.js`, `team.js`, `bom.js`, `dropTests.js`, `substrates.js`), plus v1's `cad-drawings.astro` for the drawing sheets. Pages: `team.njk`, `gallery.njk`, `cad.njk`, `mission.njk`, `sources.njk`. Data: `people.js`, `leads.js`, `gallery.js`, `cad.js`, `previousVersions.json`.
"[x]" = present verbatim apart from dashes. "[~]" = present, wording changed (reason given).

## Meet the Team (team.njk)

| Item | Where now |
|---|---|
| Group photo, alt text, five names and roles (`team.json`) | [x] opening photo (uncropped, so hotspots can sit on faces) and the name chips |
| Photo, role, three "own words" answers, optional what is next + one link | [x] per person, all from `people.js`; every `null` shows a marked slot (never invented text) |
| Tappable hotspots | [x] built, **disabled** (five disabled buttons, no overlay) until `groupPos` is set per person |
| Name signs itself | [x] clip-path reveal plus a pen underline when the section arrives; instant under reduced motion |
| Follow their work | [x] native `details` toggle per person: 13-page strip, 11-chapter mini Journey timeline, the full list of credited sections with links. Data in `leads.js` |
| Roster with counts | [x] counts are computed from `leads.js`; Lucas shows "Built this website" (no Led by credit) |
| Lucas has no Led by credit | His only entry is the site footer credit ("Web development led by Lucas"), shown as "This website" |

`leads.js` mirrors every `led()` call in the templates (Aidan 12, Nate 17, Sabrina 11, Maddie 3). The check script compares the counts, so a new credit added to a page without `leads.js` fails the run.

## Gallery.jsx -> gallery.njk

| Source item | Where now |
|---|---|
| Hero, intro paragraph | [x] opening |
| Four sections (Build / Fabrication, The Team, Substrates, Drop Test) with their intro paragraphs | [x] one section each, v2 text |
| Substrates sub-groups "Substrate test samples" and "Substrate covers" with the covers paragraph | [x] |
| 34 photos with v2's captions | [~] 33 shown; **project-14.jpg is a HEIC with no converted copy** (unreadable), shown as a marked slot, not a broken image. Captions are v2's verbatim, dashes turned into commas |
| Google album link and paragraph | [x] |
| New | category filter, Process filter, status line, keyboard lightbox (caption, credit, date, "caption to check" flag), thumbnails (720 px) so the grid is light |

Not built, and why: **person filter** (nothing records who is in each photo) and **month filter** (no photo has a date). The month filter appears by itself once two or more photos get a `date` in `gallery.js`.

### Process classification (my reading of the photos; fix in `gallery.js`)
Process = working documents, not finished parts:
substrate-7 (the October grow tray, dated 20th and 31st, one sample circled), substrate-2 (the scoring spreadsheet), cover-1 and cover-4 (CAD renders of covers), cover-2 and cover-5 (clear prototype covers on a bench). 6 photos. No sketch, whiteboard or clearly failed print could be identified in the 33 readable photos.

### Captions that do not match the photo (flagged "check caption", kept verbatim)
The same shuffle Phase 2 found. In the lightbox each shows what the photo actually is. project-5 (shows the TDC on its frame, not the carrier board), project-6 (a Raspberry Pi in a hand, not the camera mount), project-7 (the circuit board, not plant clips), project-12 (a grey cube), project-10 and project-11 ("team" and "showcase table" but they show printed parts), project-13 (empty black shell, no kale), project-8 and project-9 (the black enclosure, not a drop rig or dyed water), substrate-1 (blank gradient), substrate-2/3 (spreadsheet, hand holding a part), cover-2/3/4/5. The real team photo is `home-team.jpg`.

## Cad.jsx -> cad.njk

| Source item | Where now |
|---|---|
| Hero, subtitle, two buttons | [x] opening (counts now say drawing sheets) |
| CAD models: glTF export, 19 parts, per-part standalone-model slots "not exported yet" | [~] intro kept; the live viewer is on The Nanolab page (Phase 4), so this page links there. All 19 parts listed with role, description, drawing link and "3D model: not exported yet" |
| Engineering drawings: intro, subsystem grouping, PCB schematic PDF | [x] 14 sheets (G0000 to G0013) grouped by subsystem, plus the schematic PDF as a linked card (a browser cannot zoom a PDF in the viewer, and no PDF rasteriser is installed) |
| "Parts without a drawing" sentence | [x] verbatim |
| Native CAD downloads: 37 files grouped by subsystem | [x] 35 exist in `src/assets/cad-files/` (copied from v1's published folder) and link with type and size. **2 are marked slots, too large for the site folder:** `Nanolab Assembly.SLDASM` (33 MB) and `Resin Addin TDC.SLDPRT` (78 MB) |
| Software section (SolidWorks, KiCad), two buttons | [x] |
| New: zoom viewer (wheel/pinch, drag, + - 0 1 arrows [ ] Esc, double-click), photos of printed parts with lightbox, Previous versions | done |

Drawing sheets: the v2 repo has no drawing images; the 14 sheets are v1's `cad-1,2,4,6,8,10,12,14,16,17,18,21,23,25.jpg`, whose captions in v1 were wrong ("Nanolab enclosure" for a sheet, etc.). Sheet numbers and titles are read from each sheet's title block. The other 12 `cad-*.jpg` are photos or renders of printed parts, captioned by what they show.
Note on the count: v2 counted 14 drawings (13 sheets plus the PDF). Here TDC V2 Top (`TDC V2 Top.SLDDRW`, listed under TDC Bottom V2 in v2) has its own sheet, so it is 14 sheets plus the PDF.

### Previous versions
`C:\Users\Lucas\Downloads\CAD Files-20261124T235513Z-1-001\CAD Files\Previous Versions`: 110 files (SolidWorks lock files `~$...` skipped). 65 carry a month and day in the name and are listed in 15 families, earliest first (December before January). 45 have no date in the name and are counted, not listed. Dates are read from the names only ("12-5" is 5 December; "Dec 4" and "12.4.25" also parsed). A year exists in only two names (12.4.25 and 1.12.26), so no year is added elsewhere. Copy names like "(1)" are kept and marked "copy". Nothing was copied into the site. Every family carries "Render preview: coming with the Blender renders".

## Mission.jsx -> mission.njk

| Source item | Where now |
|---|---|
| Hero tag, H1, tagline, paragraph, two links | [~] tagline "An engineering design problem, not just a plant grower" became "An engineering design problem, with a plant in it" (avoids the banned "not X" pattern) |
| The Problem: four paragraphs | [x] |
| Constraints: intro, five numeric cards (2 U, 5 V, 100, 50 mL, 24 V with v2's labels and notes) | [x] counters |
| Three qualitative cards (condensation, modular, web interface) | [x] as numbered items 7 to 9 in the list under the drawing |
| Italic note about the bill of materials | [x] |
| Our Approach: three paragraphs, two buttons | [x] |
| New: the box drawn to scale with nine pen labels | 20 x 10 x 10 cm wireframe, width and height at one scale, depth at half length (cabinet oblique, stated in the caption); draws itself, labels appear one by one |

Each pen label points only at a link the project copy states:
1 envelope: "every dimension of the enclosure answers to a NASA HUNCH constraint" (Assembly.jsx). 2 power: 5 V USB-A, 500 mA cap (BOM), long-term pump saves 320 mA (pumpSpecs). 3 $100: TDC V2 "to cut weight and cost" (parts.js). 4 50 mL: the 50 mL reservoir pouch (BOM). 5 mechanical delivery: "pushed the design toward capillary action" (Mission.jsx). 6 24 V start signal: **no part is named anywhere in the copy**, so the label says so and points at wiring only. 7 condensation: removable reservoir "stops moisture contaminating the electronics" (BOM, Journey). 8 modular: sliding shelf system (Mission.jsx). 9 web interface: "run and record without being opened" (Mission.jsx).
Positions of the drawn features (dome, shelves, pouch, port, wall, screen) are my sketch of a simplified nanolab, not a CAD view.

## Sources.jsx -> sources.njk

| Source item | Where now |
|---|---|
| Hero, subtitle, "Good engineering shows its work" paragraph | [x] opening |
| Citation status (`sourcesNote`) | [x] |
| 34 entries in 10 categories, verified link vs "citation pending" | [x] all 34, 22 with the pending tag, 12 linked. Titles and notes de-dashed |
| Site Colophon | [~] Astro, Lenis, Tailwind notes now say they belong to the earlier version; Three.js note kept (the viewer is coming back on The Nanolab); **added Eleventy and Google Fonts** because they are what this version uses |
| Team and credits: school, location, program, five names and roles, subtitle | [x] names link to Meet the Team |
| NASA HUNCH credit paragraph | [x] |
| New: privacy note | no tracking, cookies or analytics, nothing stored in the browser. **It states honestly that the four typefaces load from Google Fonts**, so Google sees the visitor's IP address |
| New: accessibility note | what is done, and what has not been (no outside audit). Marked open items: where to report a problem |

## Questions for Lucas (Phase 3)

1. Individual team photos and text: fill `people.js`. Who stands where in `home-team.jpg`? Give `groupPos` for each (percent from the top-left of the photo), and the hotspots switch on.
2. Gallery captions: about 20 v2 captions do not match their photos (list above). Give the right ones or confirm I should keep the flagged caption and let the photo speak.
3. Photo dates (any, even a month) switch on the Month filter. Who is in which photo would allow a Person filter.
4. `project-14.jpg` (HEIC): export a JPG as `project-14-web.jpg` and rerun `scripts/gallery-thumbs.py`.
5. The two big native CAD files (33 MB and 78 MB): host them (Drive link?) or leave as slots?
6. Previous versions: confirm that "12-5" means 5 December 2025, and that I may state the year.
7. The drawing sheets come from v1's images. If SolidWorks drawings are re-exported as PDF or PNG at higher resolution, zoom gets sharper (the sheets are about 900 px wide).
8. Mission pen label 6 (24 V start signal): is there a part or a decision this constraint shaped?
9. Privacy: host the fonts on the site to remove the one third-party request? Accessibility: where should a visitor report a problem?
10. Led by credits: confirm each one with its person (they are shown as written).


---

# CONTENT-CHECK, Phase 4a: The Nanolab (everything except the Blender renders)

Sources: `v2-react/src/pages/Assembly.jsx`, `components/threed/*` (AssemblyViewer, PartViewerSlot, norm.js), `data/parts.js`, `bom.js`, v1's
`assembly3d.js` behaviour, the 14 drawing sheets (BOM and title blocks read from the images), `enclosure-1.jpg` (the team's annotated view).
Locations: `src/nanolab.njk`, `src/_includes/nanolab-macros.njk`, data in `src/_data/nanolab.js` (built from `parts.json`, the glTF, `cad.js`, `leads.js`).
"[x]" = verbatim apart from dashes, "[~]" = kept, wording changed (reason given), "[new]" = not in v2.

| v2 item | Where now |
|---|---|
| Hero: "Interactive 3D", "Assembly", paragraph | [~] Opening: label "Hardware, The Nanolab", H1 The Nanolab. Paragraph reworded because scroll-to-explode became a slider |
| The whole nanolab: "One model, every subsystem", 2U (20 x 10 x 10 cm) paragraph | [x] section 1 (envelope read from `bom.json`) |
| Scroll-driven explode | [~] explode slider (the page no longer hijacks scroll) |
| Viewer: orbit, click to isolate, Isolate / Labels / Reset toolbar, parts list with 19 parts, selected-part card | [x] all kept. Wireframe and the Fasteners toggle were dropped: fasteners are now ordinary parts with eye toggles |
| Per-part deep dive, one section per part (subsystem, name, role, description, source files, 3D slot or image) | [x] section 4: a spec card for every part (30 entries incl. the 19), source files now real downloads, render slot (see below) |
| How it goes together, "A modular enclosure, two missions" and its paragraph | [x] section 5 |
| Two configurations A and B (all bullets) | [x] section 5 |
| Enclosure design: four features | [x] section 5 |
| Enclosure diagram (SVG) | [~] redrawn in the site's pen style, same labels and text, Fig. 2 |
| Enclosure photo `enclosure-1.jpg` and caption | [x] Fig. 3, also the no-JS and no-WebGL fallback image of the viewer |
| NASA HUNCH design space paragraph and six constraint cards | [x] section 5 (paragraph, then six facts from `bom.designConstraints`) |
| One enclosure, two missions (pump rates) | [x] section 5 (values from `bom.pumpSpecs`) |
| Iterating the hardware (door screws, walls, wire holes, substrate modules) and the wiring paragraph | [x] section 5 |
| Manufacturing split and VOC lesson | [x] section 5 |
| All 19 parts and their data | [x] cards 1 to 19 carry name, subsystem, role, description, files; "Part n" numbers follow `parts.json` |
| New | live 3D with eye toggles and subsystem eyes, studio light and soft shadow, mount tree, needs table, drawing BOM, 11 extra cards (two insert BOM items, 6 PCB components, 3 USB-B sub-parts), render slots |

## Where each fact on the new sections comes from
- **Quantities**: the drawing BOM on sheet G0000 (items 1 to 15). The 3D model counts are the number of glTF nodes (16 m3_short, 5 USB-A, 2 pin-socket 2x02, 2 side doors). Plant Clip V2 is 2 in the BOM and 1 in the 3D model and in this version; cards show 1 and the BOM table keeps the printed 2.
- **Material**: the MATERIAL box of each drawing sheet's title block (G0000 PETG, PLA, Resin; G0001 PETG; G0002 Resin; G0003 PLA; G0004 PETG; G0005 PLA; G0006 PETG; G0007 PETG; G0008 to G0013 PETG). No other material is shown. Resin Addin TDC, the PCB parts, the sensor, the USB-B connector and the fasteners show a best guess marked "estimated" (see below); only the Rockwool Window was already guessed as clear.
- **Led by**: only where a section in `leads.js` covers the part (enclosure parts: Journey chapter 6, Maddie; TDC: Geometry section 4, Nate; grate and cover: Substrates, Sabrina; camera module and electronics: AI Vision & Control, Aidan; water parts: Aeroponics section 4, Nate). Children are shown as "credited with" their parent. M4 inserts, m3_short and the PCB components have none. Credits stay as written until the team confirms them.
- **Needs table**: every cell is one statement from AI Vision & Control, Aeroponics, `bom.json`, the parts list, drawing G0007 (comment "Slots into pump holder on TDC V2 Bottom") or the enclosure photo notes, each with a link to the place. A cell with nothing says "not stated".
- **Tree**: parent assembly from `parts.json`, mount targets from the same statements (doors "easily screwed into heat-set inserts", shelf for electronics, lights and cameras, the TDC in the experiment-module slot, TDC Bottom "connects to the water injector"), sub-components from the glTF hierarchy, inserts from the drawing BOM.
- **glTF node names**: three.js rewrites them (spaces to "_", "." and "/" removed). `nanolab.js` normalises both sides before matching `glMatch`, and the viewer then uses the loader's own node index, so nothing is matched by name in the browser. Eight of the sixteen m3_short instances have no name in the file; they are matched through the mesh they share with a named one (after the de-duplication all sixteen share one mesh).

## Marked "to confirm" or "estimated" on the page (Lucas's answers, 2026-11-25)

- **m3_short = M3 heat-set inserts (team believes, "I think")**: the 16 m3_short parts of the 3D model are labelled "M3 heat-set insert" and merged with the BOM's 16 M3 heat-set inserts (item 2). There is no separate m3_short entry and no separate "not in the 3D model" entry. Total stays 16, never split per door. Still carries the "to confirm" chip until the team confirms.
- **USB-B Connector**: renamed from v2's "USB-B Camera Clip (Reservoir)" to the drawing BOM name "USB-B Connector" in the data, cards, tree, labels, needs table and the CAD & Drawings note. Left as is, flagged: its role and description in `parts.json` (v2 text) still describe a camera clip, and the AI Vision & Control spec line about a USB camera clipped to watch the pump and reservoir; the part id stays `usb-b-camera-clip` so links keep working. Ask the team whether that wording should change.
- **M4 heat-set inserts (team believes, "I think")**: the four M4 inserts are attached to the Nanolab Shell in the tree and cards. Chip "to confirm" stays.
- **Plant Clip V2**: this version has one. Card and tree show quantity 1 ("this version; the drawing BOM lists 2"). The BOM table on the page still prints the sheet's 2, as written on the drawing.
- **Materials marked "estimated"**: where the drawing title block gave none, the card shows a best guess with an "estimated" chip and the reason (Resin Addin TDC: resin; HexaFlow PCB: FR-4 fibreglass with copper; soil moisture sensor: PCB; heat-set inserts: brass; Rockwool Window: clear PETG; USB-B Connector and its sub-parts: steel shell and plastic; PCB components). Nothing marked "estimated" is a team statement.
- **Render material and colour guesses** for the Blender renders: `src/_data/renderMaterials.json`, one entry per part, every entry `estimated: true`. Colours read from the team photos in `src/assets/images` (shell `#1d1b1f` from cad-3.jpg, grey TDC dome `#454b4c` from cad-5.jpg, black frame `#1d1d1f` from project-4.jpg, white camera holder `#c0c1bf` from cad-9.jpg, PCB green `#3d5c50` from the enclosure-1.jpg CAD view), otherwise from the glTF colours and the part type. Parts with no photo (grate, ball and socket mount, cover) are guessed black like their neighbours.
- 3D model file: the glTF was de-duplicated (see Phase 4b hook below); node names and hierarchy are unchanged.

## glTF size
`Nanolab_Assembly.gltf` and its 35 `.bin` files were 15.1 MB (35 buffers). After `dedup` and `prune` (no Draco, no meshopt, no quantization, so the viewer needs nothing new) it is 7.2 MB (22 buffers, 22 meshes, 123 accessors). The 16 m3_short instances and the repeated USB-A and pin-socket parts now share one buffer each. 49 nodes, names, hierarchy and world transforms are identical (checked). The original is kept outside the served assets in `model-backup/` as `Nanolab_Assembly.original.gltf` with its `.bin` files.

## Phase 4b hook (renders)
Per part id: `src/assets/renders/<part-id>/hero.webp`, `turntable/00.webp` to `35.webp`, optional `in-assembly.webp`. `nanolab.js` checks the disk at build time; with the files present and a rebuild, the card shows the drag-to-rotate turntable (arrow keys too) and links the hero.


## Change 2026-11-25 (Lucas): credits removed, new team photo, new Home opening
- **All "Led by" credits removed site-wide.** Removed: every `led()` call (43), the Nanolab part cards' "Led by" field, the Journey "Who led what" table (replaced by "What failed, and what we changed", keeping the five first-person note slots), "Found by Sabrina, prototyped by Nate" credit line on Journey chapter 3, the "Page built by Lucas, Web Development Lead" line on Drop Testing, the `led` macro and its CSS, `leads.js`, and "Follow their work" (toggle, strips, mini timeline, per-person credit counts on the roster) with its JS and CSS. Verify scripts no longer compare leads; they now assert none exist. Footer and Sources keep a plain "Website built by Lucas" (no role ranking); remove if Lucas prefers.
- Meet the Team keeps each person's role title (real team roles) and nothing that ranks contributions. The roster no longer shows credit counts.
- Note slots kept: only first-person "in your words" experience prompts. The one slot on Home that carried "Led by Maddie, Scheduler and Modularity Lead" lost that text.
- **Team photo:** `team-fdr.jpg` replaces `home-team.jpg` on Meet the Team opening, Home section 5, Sources opening and Gallery (new first entry in The Team group, thumbnail made by `gallery-thumbs.py`). Caption "The HexaFlow team with their display at the NASA HUNCH Final Design Review." Credit "Photo: HexaFlow team". `home-team.jpg` was not in v2 Gallery, so it is not in the Gallery; it stays in assets unused. Hotspots stay disabled until `groupPos` is filled in `people.js`.
- **Home opening** is now the project: `drop-test-1.jpg` (dyed purple water across the hex dome), same headline, intro, buttons and paper-sheet transition.
- **HUNCH wording:** the team did not choose HUNCH (school curriculum). "Why I joined" became "What I learned" (`people.js` field `learned`). Grep of src found no text saying they chose, joined or applied to HUNCH (remaining "chose/chosen" are about substrates, hexagons, design decisions).


## Change 2026-11-26 (Lucas): Home leads with the three NASA Glenn drops
Lucas: "we only had 3 real drop tests where we got good data". The local 14 ft rig numbers are kept everywhere, but always labelled "local drop rig (14 ft, about 0.9 s of free fall), not NASA Glenn" and no longer lead.
- **Home opening dek:** "Nine free-fall drops, 14.7 mm of measured capillary movement" became "Three drops at the NASA Glenn 2.2-Second Drop Tower in Ohio" (fact from `dropTests.json`).
- **Home Key numbers (section 3):** counters are now 3 drops at NASA Glenn, 2.2 s window, 0.48 mm, 10.12 mL. The 14.7 mm counter and the 9-drops counter were removed from Home. The caption points to Drop Testing and the Design Journey for the local-rig numbers.
- **Home build log:** lede "fifteen drops" became "a local drop rig, three drops at NASA Glenn"; the Test entry now opens with the local-rig label (six drops, then nine, as before).
- **Where the local numbers live now (nothing lost):** Drop Testing section 3 has a "Local drop rig (14 ft, about 0.9 s of free fall), not NASA Glenn" subheading with the six counters (14.7 mm mean, 48%, 9 drops, 9.9 mm Suite A, 4.28 mm, 31.79 mm), the 13-row table (basis column says "Local rig"), and Fig. 4. The Design Journey chapter 7 keeps the six-then-nine story, 9.9 to 14.7 mm, 48% and the 4.28 to 31.79 mm spread, now labelled local rig, with a pointer to chapter 10 for the Glenn drops. The sentence "The '9 drops' figure cited elsewhere refers to the revised Suite B" was dropped because nothing leads with it any more.
- **Drop Testing results lede** now leads with the three Glenn drops (Drop 1 best dispersal, hexagons cleaned before Drop 2, Drop 3 double water, all from `dropRuns`). No Glenn millimetre figure exists in the data, so none is shown. Scrub beat IV "improved by about 48%" now says "on the local 14-foot rig".
- **Geometry** (Capillary physics): lede, 14.7 mm counter and the nine-drops counter relabelled "local rig (14 ft), not NASA Glenn".
- **Journey:** chapter 7 title in `journey.json` changed from "Drop, measure, repeat, nine times" to "Drop, measure, repeat, on the local rig" (also shows on Home); counters and closing note relabelled ("nine on the local 14-foot rig, then three at NASA Glenn"; "fifteen drops on the local rig, three at NASA Glenn").
- Checked every other page for "nine", "9 drops", "fifteen", 14.7, 4.28, 31.79, 48%: no other page presents the local rig as the main result. No "Led by" and no wording that the team chose HUNCH was added.

## Fact corrections 2026-11-26 (Lucas)
- **The $100 budget was the team's own limit, not a NASA HUNCH rule.** Changed: Home sidenote and Table 1 ("Budget (our own limit)"); Journey chapter 1 (text in `journey.njk` and `journey.json`: HUNCH list is now the 2U box, 5 V USB-A and mechanical water, then "We set ourselves a $100 budget on top of that."), its constraints table ("$100, our own limit"); Mission lede ("The team added one rule of its own: a $100 budget."), counter note ("our own budget cap"), page description, pin 3 label ("$100 budget, our own cap") and list entry; The Nanolab constraints paragraph ("The team also set itself a $100 budget.") and the Budget fact label; `bom.json` `designConstraints.budget` ("$100 total build (the team's own limit)"). Journey dek ("a $100 budget") states no attribution and stays. Grep of src for "100" near HUNCH/NASA/constraint/rules found nothing else.
- **The box is 10 x 10 cm in footprint and 20 cm tall** (G0000 drawing shows 200.00 vertical). The Mission wireframe is redrawn as a tall box (width 10 cm, depth 10 cm at half length, height 20 cm; 1 cm = 20 units, `viewBox 0 0 1000 680`), the 20 cm dimension is on the vertical edge, pen labels and pins re-placed, same self-drawing animation (classes s1 to s11, k1 to k9 kept). Orientation is stated as "10 x 10 cm footprint, 20 cm tall" in: Mission counter, pin 1 label and list, figure caption and drawing description; Home Table 1; Journey chapter 1 text and table; Nanolab constraints paragraph; `bom.json` envelope. Plain "20 x 10 x 10 cm" without orientation was left as is (Home Assembly lede, Journey stage alt text, Home figure caption).

## Removal 2026-11-26 (Lucas)
- The per-person "note to next year's HUNCH team" is removed from Meet the Team: the handwritten closing note block, the `note` field and its comment in `people.js`, its `.tm-note` CSS and its README row. No JS or verify script referred to it.
