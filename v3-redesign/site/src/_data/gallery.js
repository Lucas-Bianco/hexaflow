// Gallery data. Every photo and caption from v2 Gallery.jsx, in v2's order and groups.
//   caption  : v2's caption, verbatim (em dashes turned into commas by the site-wide rule)
//   alt      : what the photo actually shows (written by Claude from the image; used for screen readers)
//   check    : set when the v2 caption does not match what the photo shows; the lightbox then marks it for the team
//   process  : set for working documents (test logs, scoring sheets, CAD renders, prototype covers); the text says which
//   date     : null until the team supplies it (no photo has a recorded date); the Month filter appears by itself
//              once two or more different months are filled in, as "YYYY-MM"
// Photos that cannot be decoded (HEIC with no converted copy) are not shown; they are listed in `unreadable`.
const { dims } = require("./galleryDims.json");
const nodash = (s) => String(s).replace(/\s*—\s*/g, ", ");

// [id, category, sub-group, v2 caption, what the photo shows, caption problem (or null), process kind (or null)]
const raw = [
  // Build / Fabrication
  ["project-1", "build", null, "Full project assembly, front view", "The assembled nanolab, a small white printed box with a power cable on top, electronics visible through the front.", null, null],
  ["project-2", "build", null, "Full project assembly, side view", "The assembled nanolab seen from the side, white printed walls with wiring behind them.", null, null],
  ["project-3", "build", null, "TDC module close-up", "The grey printed TDC module from above: a hexagonal lattice dome inside a square frame with corner screws.", null, null],
  ["project-4", "build", null, "Hexagonal channel detail", "The TDC dome sitting on a black open frame with shelves underneath.", null, null],
  ["project-5", "build", null, "Electronics carrier board", "The TDC dome on its black frame, the same view as the previous photo.", "The photo shows the TDC on its frame, not a circuit board.", null],
  ["project-6", "build", null, "Camera and LED mount", "A hand holding a Raspberry Pi board with cables attached.", "The photo shows a Raspberry Pi board, not the camera and LED mount.", null],
  ["project-7", "build", null, "Plant clips seated in the TDC", "A green circuit board with a hexagonal pattern of pins, lit purple, on a desk.", "The photo shows the carrier circuit board, not plant clips.", null],
  ["project-12", "build", null, "Reservoir and pump assembly", "A grey printed cube with a slot on one side and a small connector on top.", "The photo shows a grey printed cube; no reservoir or pump is visible.", null],
  ["project-14", "build", null, "TDC with kale in the plant clips", "A hand holding the printed square TDC plate with its hexagonal dome, four gold heat-set inserts, and a thin kale stem held by two black plant clips.", null, null],
  ["project-15", "build", null, "Project build photo 15", "Top view of the printed hexagonal capillary dome seated in a square plate with four gold heat-set inserts.", null, null],
  // The Team
  ["team-fdr", "team", null, "The HexaFlow team with their display at the NASA HUNCH Final Design Review.", "The five team members in black pullovers with the hexagon logo, standing beside their display board and the nanolab hardware on a NASA HUNCH table.", null, null],
  ["project-10", "team", null, "Team at the TDC showcase", "A square TDC cover with clay-pebble grate bars seen from above.", "The photo shows a TDC cover with a grate, not people. The team photo is on Home and at the top of Meet the Team.", null],
  ["project-11", "team", null, "TDC showcase table overview", "A grey printed cube with a gridded top and a small plug, standing on a plain surface.", "The photo shows one printed part on a plain surface, not a showcase table.", null],
  // Substrates: samples
  ["project-13", "substrates", "samples", "Kale held in plant clips during an inversion test", "A tall black printed shell standing empty on a white surface.", "The photo shows an empty black shell; no kale or clips are visible.", null],
  ["substrate-1", "substrates", "samples", "Substrate test, sample 1", "A plain pink-to-blue gradient image with no visible subject.", "The file is a blank colour gradient.", null],
  ["substrate-2", "substrates", "samples", "Substrate test, sample 2", "A screenshot of a spreadsheet: the scored substrate decision matrix.", "The photo is the scoring spreadsheet, not a sample.", "scoring sheet"],
  ["substrate-3", "substrates", "samples", "Substrate test, sample 3", "A hand holding a grey printed enclosure panel with small feet and a thin plant stem at one corner.", "The photo shows a hand holding a grey printed part.", null],
  ["substrate-4", "substrates", "samples", "Substrate test, sample 4", "Top view of a clear acrylic cover with metal grate bars holding clay pebbles over a hexagonal base.", null, null],
  ["substrate-5", "substrates", "samples", "Substrate test, sample 5", "A hand holding a clear cover with a round window onto rockwool, seen from above.", null, null],
  ["substrate-6", "substrates", "samples", "Substrate test, sample 6", "A hand holding a clear cover with grate bars over clay pebbles and a small sprout.", null, null],
  ["substrate-7", "substrates", "samples", "Substrate test, sample 7", "The October grow tray: two trays of labelled substrate samples dated October 20th and October 31st, one sample circled in red.", null, "test log"],
  ["substrate-8", "substrates", "samples", "Substrate test, sample 8", "Top view of a rockwool cover with a thin plant stem inside a ring of hexagonal channels.", null, null],
  // Substrates: covers
  ["cover-1", "substrates", "covers", "Rockwool cover (sensor port)", "A CAD render of a clear square cover plate with a large round window and small sensor cutouts.", null, "CAD render"],
  ["cover-2", "substrates", "covers", "Clay pebble mesh grate", "A flat clear acrylic plate with a round outline on a speckled surface.", "The photo shows a clear round-window plate, not a mesh grate.", "prototype cover"],
  ["cover-3", "substrates", "covers", "Pine bark cover", "A clear cover with a round window over rockwool, held to the camera.", "The photo shows rockwool under the cover, not pine bark.", null],
  ["cover-4", "substrates", "covers", "Illite clay cover", "A CAD render of a square grate with seven vertical slots.", "The render shows the slotted grate, not an illite clay cover.", "CAD render"],
  ["cover-5", "substrates", "covers", "Inversion test, all covers", "A single clear slotted grate plate lying flat on a speckled surface.", "The photo shows one clear grate plate, not all the covers.", "prototype cover"],
  ["cover-6", "substrates", "covers", "Cover detail, front view", "A clear cover with horizontal grate bars holding clay pebbles.", null, null],
  ["cover-7", "substrates", "covers", "Cover assembly", "A cover with a round window onto rockwool, held up in a hand.", null, null],
  ["cover-8", "substrates", "covers", "Installed covers", "A cover with vertical grate bars over dark clay pebbles, held in a hand.", null, null],
  // Drop Test
  ["project-8", "drop", null, "Drop test rig and setup", "A tall black printed enclosure with a blue USB cable on top and shelves visible at the front.", "The photo shows the black enclosure, not a drop rig.", null],
  ["project-9", "drop", null, "Water dispersal, dyed, post-drop", "The back of the black printed enclosure with a blue USB cable on top.", "The photo shows the black enclosure from behind; no dyed water is visible.", null],
  ["drop-test-1", "drop", null, "Drop test, filtered dispersal", "Dyed purple water spreading across the hexagonal channels of a blue-resin dome, on a wooden table.", null, null],
  ["drop-test-2", "drop", null, "Drop test, channels filling", "Dyed water beading on the hexagonal lattice of a blue-resin dome on a wooden table.", null, null],
  ["drop-test-3", "drop", null, "Post-drop caliper measurement", "Teal dyed water on the hexagonal dome with measuring tools and electronics behind it.", null, null],
];

const unreadable = [
];

const items = raw.map(([id, cat, sub, caption, alt, check, process]) => {
  const d = dims[id];
  return {
    id, cat, sub, caption: nodash(caption), alt, check, process,
    date: null, credit: "HexaFlow team",
    thumb: "/assets/images/gallery/" + id + ".jpg",
    full: "/assets/images/" + d.file, w: d.w, h: d.h,
    tw: Math.min(d.w, 720), th: Math.round((d.h * Math.min(d.w, 720)) / d.w),
  };
});

const categories = [
  { id: "build", label: "Build / Fabrication", intro: "The full nanolab and the TDC module from every angle: the hexagonal capillary channels, the electronics carrier board, the camera and LED mount, the plant clips, and the reservoir and pump assembly that feeds the root zone." },
  { id: "team", label: "The Team", intro: "Five students, one 2U box. These are the team and the showcase table at the Tri-County Design Challenge where the finished project was presented." },
  { id: "substrates", label: "Substrates", intro: "Eight substrate samples went into the October test. Only pine bark produced growth; the rest grew mold, which drove the pivot to aeroponics with rockwool and clay pebbles as anchors. The kale inversion shot shows a plant held in the clips under the same containment check the covers had to pass." },
  { id: "drop", label: "Drop Test", intro: "The drop test rig and setup, dyed water dispersal after a drop, and the post-drop caliper measurements from the NASA Glenn 2.2-Second Drop Tower. Three drops were run: Drop 1 produced the best capillary dispersal, Drop 2 followed the hexagons being cleaned out, and Drop 3 was the double-water run." },
];

const subs = {
  samples: { label: "Substrate test samples" },
  covers: { label: "Substrate covers", intro: "One purpose-built cover per substrate, iterated through five grate attempts until a horizontal grate finally held the clay pebbles in place. The moisture-sensor cutout had to be repositioned every time the plant cutout changed, a constant tradeoff between sensor reach and a secure hold." },
};

categories.forEach((c) => { c.count = items.filter((i) => i.cat === c.id).length; });
items.forEach((it, i) => { it.n = i + 1; });
const processCount = items.filter((i) => i.process).length;
const months = Array.from(new Set(items.map((i) => i.date).filter(Boolean))).sort();
module.exports = { processCount, items, categories, subs, unreadable, months, albumUrl: "https://photos.app.goo.gl/YoSgDdvfpjroUKgU9" };
