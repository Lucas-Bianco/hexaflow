// HexaFlow v3: Eleventy config.
// Default build is at the site root. For GitHub Pages later:  PATH_PREFIX=/hexaflow/ npm run build
const fs = require("fs");
const path = require("path");

module.exports = function (eleventyConfig) {
  // Cache-buster for style.css / main.js: a new value every build so browsers never keep a stale stylesheet (2026-12-03).
  eleventyConfig.addGlobalData("buildId", String(Date.now()));
  const site = JSON.parse(fs.readFileSync(path.join(__dirname, "src/_data/site.json"), "utf8"));
  const team = JSON.parse(fs.readFileSync(path.join(__dirname, "src/_data/team.json"), "utf8")).team;
  const flat = site.groups.flatMap((g) => g.pages.map((p) => ({ ...p, group: g.id })));

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });
  eleventyConfig.setServerPassthroughCopyBehavior("passthrough");

  // Strip em dashes from v2 copy that is shown on the page (site rule: no em dashes).
  const nodash = (s) => String(s).replace(/\s*—\s*/g, ", ");
  eleventyConfig.addFilter("nodash", nodash);
  // Same, plus the wording fix d-journal made for the banned "not X" pattern.
  eleventyConfig.addFilter("copyfix", (s) => nodash(s).replace(", not a failure:", " rather than a failure:"));
  // Split a multi-paragraph string on blank lines
  eleventyConfig.addFilter("paras", (s) => String(s).split(/\n\s*\n/));
  // Person lookup by first name: {name, id, role}
  eleventyConfig.addFilter("person", (name) => {
    const t = team.find((m) => m.name === name) || { name, role: "" };
    return { name: t.name, id: t.name.toLowerCase(), role: t.role };
  });
  // Previous / next page and current group for a page id
  eleventyConfig.addFilter("neighbors", (id) => {
    const i = flat.findIndex((p) => p.id === id);
    return {
      index: i + 1,
      total: flat.length,
      prev: i > 0 ? flat[i - 1] : null,
      next: i >= 0 && i < flat.length - 1 ? flat[i + 1] : null,
      group: i >= 0 ? flat[i].group : null,
      page: flat[i] || null,
    };
  });
  eleventyConfig.addFilter("pad2", (n) => String(n).padStart(2, "0"));
  eleventyConfig.addFilter("json", (o) => JSON.stringify(o));

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    pathPrefix: process.env.PATH_PREFIX || "/",
    templateFormats: ["njk", "md", "html"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
};
