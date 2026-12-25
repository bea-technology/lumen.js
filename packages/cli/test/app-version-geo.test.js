"use strict";
// app-version.json (the tiny new-version check) and the GEO files (llms.txt, llms-full.txt, md/, <route>.html).
// Run: node --test packages/cli/test/app-version-geo.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");

const LIB = path.join(__dirname, "..", "lib");
const CORE = path.join(__dirname, "..", "..", "core", "src", "update-check.js");
const { writeAppVersion, versionOf } = require(path.join(LIB, "app-version.js"));
const { writeSeoFiles, writeGeoFiles } = require(path.join(LIB, "seo-files.js"));

function makeProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lmgeo-"));
  const src = path.join(root, "src");
  fs.mkdirSync(path.join(src, "views"), { recursive: true });
  for (const v of ["home", "about", "pricing", "nav"]) fs.writeFileSync(path.join(src, "views", v + ".view"), "<div>" + v + "</div>");
  fs.writeFileSync(
    path.join(src, "index.html"),
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Old shell title</title></head><body><div app></div><script src="/js/lm.js"></script></body></html>'
  );
  fs.writeFileSync(
    path.join(src, "seo.json"),
    JSON.stringify({
      site: "example.com",
      name: "Example Co",
      description: "Example Co builds sites in Riyadh.",
      lang: "en",
      routes: {
        "": { title: "Example Co — Home", description: "Home of Example Co.", body: "Welcome to Example Co. We build websites." },
        "/about": { title: "About Example Co", description: "Who we are.", body: "Founded in 2019 in Riyadh." },
        pricing: { title: "Pricing", description: "Our plans.", body: "Plans start at 100 SAR.", type: "product" },
        "blog/:slug": { title: "Blog post", description: "x", body: "y" },
      },
    })
  );
  const dest = path.join(root, "dist");
  fs.mkdirSync(path.join(dest, "js"), { recursive: true });
  fs.copyFileSync(path.join(src, "index.html"), path.join(dest, "index.html"));
  return {
    root,
    src,
    dest,
    config: {
      project_info: { Title: "Example Co", Description: "desc", MetaTags: { "og:image": "https://example.com/og.png" } },
    },
  };
}

const read = (p) => fs.readFileSync(p, "utf8");

test("app-version.json: tiny, and the version is the build stamp in UTC", () => {
  const p = makeProject();
  const build = Date.UTC(2026, 11, 18, 12, 0);
  const done = writeAppVersion(p.dest, build);
  const raw = read(path.join(p.dest, "app-version.json"));
  assert.deepStrictEqual(JSON.parse(raw), { build, version: "2026.12.18.1200" });
  assert.strictEqual(done.version, "2026.12.18.1200");
  assert.ok(raw.length < 80, "the file stays tiny: " + raw.length);
  assert.strictEqual(versionOf(build), "2026.12.18.1200");
});

test("robots.txt names the AI agents and still points to the sitemap", () => {
  const p = makeProject();
  const done = writeSeoFiles(p.root, p.dest, p.config);
  assert.strictEqual(done.site, "https://example.com");
  const robots = read(path.join(p.dest, "robots.txt"));
  assert.ok(robots.includes("User-agent: *\nAllow: /"));
  for (const ua of ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"]) {
    assert.ok(robots.includes("User-agent: " + ua + "\nAllow: /"), ua);
  }
  assert.ok(robots.includes("/llms.txt"));
  assert.ok(robots.endsWith("Sitemap: https://example.com/sitemap.xml\n"));
  const sitemap = read(path.join(p.dest, "sitemap.xml"));
  assert.ok(sitemap.includes("<loc>https://example.com/</loc>"));
  assert.ok(sitemap.includes("<loc>https://example.com/about</loc>"));
  assert.ok(!sitemap.includes(":slug"), "item pages are not in the static sitemap");
  const seo = JSON.parse(read(path.join(p.dest, "seo.json")));
  assert.strictEqual(seo.site, "https://example.com");
  assert.strictEqual(seo.name, "Example Co");
});

test("GEO files: llms.txt, llms-full.txt, md/ and a static HTML page per route", () => {
  const p = makeProject();
  const done = writeGeoFiles(p.root, p.dest, p.config);
  assert.strictEqual(done.llms, true);
  assert.strictEqual(done.full, true);
  assert.ok(done.pages >= 3);

  const llms = read(path.join(p.dest, "llms.txt"));
  assert.ok(llms.startsWith("# Example Co\n"));
  assert.ok(llms.includes("> Example Co builds sites in Riyadh."));
  assert.ok(llms.includes("- [About](https://example.com/about): Who we are."));
  assert.ok(llms.includes("https://example.com/llms-full.txt"));
  assert.ok(!llms.includes(":slug"));

  const full = read(path.join(p.dest, "llms-full.txt"));
  assert.ok(full.includes("# About Example Co"));
  assert.ok(full.includes("Founded in 2019 in Riyadh."));
  assert.ok(full.includes("Plans start at 100 SAR."));

  assert.ok(read(path.join(p.dest, "md", "index.md")).includes("# Example Co — Home"));
  assert.ok(read(path.join(p.dest, "md", "about.md")).includes("> Who we are."));
  assert.ok(!fs.existsSync(path.join(p.dest, "md", "blog")));

  const about = read(path.join(p.dest, "about.html"));
  assert.ok(about.includes("<title>About Example Co</title>"));
  assert.ok(!about.includes("Old shell title"));
  assert.ok(about.includes('<meta name="description" content="Who we are.">'));
  assert.ok(about.includes('<link rel="canonical" href="https://example.com/about">'));
  assert.ok(about.includes('<link rel="alternate" type="text/markdown" href="/md/about.md">'));
  assert.ok(about.includes('<meta property="og:title" content="About Example Co">'));
  assert.ok(about.includes('<meta property="og:image" content="https://example.com/og.png">'));
  const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(about)[1]);
  assert.strictEqual(ld["@type"], "WebPage");
  assert.strictEqual(ld.url, "https://example.com/about");
  assert.strictEqual(ld.isPartOf.url, "https://example.com");
  assert.ok(about.includes("<noscript><main><h1>About Example Co</h1>"));
  assert.ok(about.includes("Founded in 2019 in Riyadh."));
  assert.ok(about.includes('<script src="/js/lm.js"></script>'), "the app shell is untouched below the head");
  assert.strictEqual((about.match(/<noscript>/g) || []).length, 1);

  const pricing = read(path.join(p.dest, "pricing.html"));
  assert.strictEqual(JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(pricing)[1])["@type"], "Product");
  assert.ok(pricing.includes('<meta property="og:type" content="product">'));

  const home = read(path.join(p.dest, "index.html"));
  assert.ok(home.includes("<title>Example Co — Home</title>"));
  assert.ok(home.includes('<link rel="canonical" href="https://example.com/">'));
  assert.ok(home.includes('<link rel="alternate" type="text/markdown" href="/md/index.md">'));
  assert.ok(home.includes("Welcome to Example Co. We build websites."));
  assert.strictEqual((home.match(/application\/ld\+json/g) || []).length, 1);
  assert.ok(home.includes('<div app></div>'));
});

test("the project's own files win (src/llms.txt, src/md, src/<page>.html, src/robots.txt)", () => {
  const p = makeProject();
  writeGeoFiles(p.root, p.dest, p.config);
  fs.writeFileSync(path.join(p.dest, "llms.txt"), "MINE");
  fs.writeFileSync(path.join(p.src, "llms.txt"), "custom");
  fs.writeFileSync(path.join(p.src, "about.html"), "<html>hand made</html>");
  fs.unlinkSync(path.join(p.dest, "about.html"));
  fs.writeFileSync(path.join(p.src, "robots.txt"), "User-agent: *\nDisallow: /\n");
  const geo = writeGeoFiles(p.root, p.dest, p.config);
  const seo = writeSeoFiles(p.root, p.dest, p.config);
  assert.strictEqual(read(path.join(p.dest, "llms.txt")), "MINE");
  assert.ok(!fs.existsSync(path.join(p.dest, "about.html")));
  assert.strictEqual(seo.robots, false);
  assert.ok(geo.pages > 0);
});

// --- update-check.js in a fake browser ---------------------------------------------------------------
function loadUpdateCheck(opts) {
  const code = fs.readFileSync(CORE, "utf8");
  const seen = { fetches: [], updates: [], bars: [] };
  const el = (tag) => ({
    tag, className: "", textContent: "", style: {}, children: [],
    setAttribute() {}, appendChild(c) { this.children.push(c); }, removeChild() {},
  });
  const ctx = {
    console,
    Promise, Date, parseInt, Math, JSON, RegExp, String, Object, Array, Error,
    setTimeout: () => 1, setInterval: () => 1,
    cl: () => {},
    appSettings: { updateCheck: Object.assign({ firstCheckMs: 1, onUpdate: (i) => seen.updates.push(i) }, opts || {}) },
    location: { href: "https://example.com/about", reload() { seen.reloaded = true; } },
    document: {
      readyState: "complete",
      currentScript: null,
      visibilityState: "visible",
      querySelectorAll: () => [{ src: "https://example.com/js/app.1000.js" }],
      getElementById: () => null,
      addEventListener() {},
      createElement: el,
      head: { appendChild() {} },
      body: { appendChild(c) { seen.bars.push(c); } },
    },
    fetch: (url) => {
      seen.fetches.push(url);
      return ctx.__fetch(url);
    },
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return { ctx, seen };
}

const resp = (o) => Promise.resolve({
  ok: true,
  json: () => Promise.resolve(o),
  text: () => Promise.resolve(typeof o === "string" ? o : JSON.stringify(o)),
});

test("update-check: asks the tiny app-version.json and shows the bar on a newer build", async () => {
  const { ctx, seen } = loadUpdateCheck({});
  const latest = Date.UTC(2026, 11, 18, 12, 0);
  ctx.__fetch = () => resp({ build: latest, version: "2026.12.18.1200" });
  const r = await ctx.lmCheckForUpdate();
  assert.strictEqual(r, true);
  assert.strictEqual(seen.fetches.length, 1, "one small request, no page download");
  assert.ok(seen.fetches[0].startsWith("/app-version.json"));
  assert.strictEqual(seen.updates.length, 1);
  assert.strictEqual(seen.updates[0].current, 1000);
  assert.strictEqual(seen.updates[0].latest, latest);
  assert.strictEqual(seen.updates[0].version, "2026.12.18.1200");
  assert.strictEqual(typeof seen.updates[0].reload, "function");
});

test("update-check: same build, nothing happens", async () => {
  const { ctx, seen } = loadUpdateCheck({});
  ctx.__fetch = () => resp({ build: 1000, version: "1970.01.01.0000" });
  assert.strictEqual(await ctx.lmCheckForUpdate(), false);
  assert.strictEqual(seen.updates.length, 0);
  assert.strictEqual(seen.fetches.length, 1);
});

test("update-check: a site without app-version.json falls back to the page", async () => {
  const { ctx, seen } = loadUpdateCheck({});
  ctx.__fetch = (url) =>
    url.startsWith("/app-version.json")
      ? Promise.resolve({ ok: false, json: () => Promise.reject(new Error("404")) })
      : resp('<html><script src="/js/app.3000.js"></script></html>');
  assert.strictEqual(await ctx.lmCheckForUpdate(), true);
  assert.strictEqual(seen.fetches.length, 2);
  assert.strictEqual(seen.updates[0].latest, 3000);
});

test("update-check: versionUrl false checks the page only", async () => {
  const { ctx, seen } = loadUpdateCheck({ versionUrl: false });
  ctx.__fetch = () => resp('<html><script src="/js/app.3000.js"></script></html>');
  assert.strictEqual(await ctx.lmCheckForUpdate(), true);
  assert.strictEqual(seen.fetches.length, 1);
  assert.ok(!seen.fetches[0].includes("app-version.json"));
});

test("a project that names itself only in src/index.html keeps its title and description", () => {
  const root = makeProject().root;
  fs.unlinkSync(path.join(root, "src", "seo.json"));
  const shell = '<!doctype html><html lang="en"><head><title>Acme | Boats for rent</title><meta name="description" content="Boats in Jounieh."></head><body></body></html>';
  fs.writeFileSync(path.join(root, "src", "index.html"), shell);
  const dest = path.join(root, "dist");
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, "index.html"), shell);
  writeGeoFiles(root, dest, {});
  const home = fs.readFileSync(path.join(dest, "index.html"), "utf8");
  assert.match(home, /<title>Acme \| Boats for rent<\/title>/);
  assert.match(home, /content="Boats in Jounieh\."/);
  assert.match(fs.readFileSync(path.join(dest, "about.html"), "utf8"), /<title>[^<]*\| Acme<\/title>/);
});

test("with no title anywhere the page is left as it is, never given an empty one", () => {
  const root = makeProject().root;
  fs.unlinkSync(path.join(root, "src", "seo.json"));
  fs.writeFileSync(path.join(root, "src", "index.html"), "<html><head></head><body></body></html>");
  const dest = path.join(root, "dist");
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, "index.html"), "<html><head></head><body></body></html>");
  writeGeoFiles(root, dest, {});
  assert.doesNotMatch(fs.readFileSync(path.join(dest, "index.html"), "utf8"), /<title>\s*<\/title>/);
});
