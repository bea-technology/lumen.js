"use strict";
// robots.txt, sitemap.xml, the crawler page and the AI/answer-engine files (GEO) for every LumenJS site.
// 2026-10-31 (Roxyon c1 queue item 8): robots.txt, sitemap.xml and seo.php + seo.json — the page search engines and
// link previews get, per route, including item pages read from Roxyon Base (see files/seo/seo.php). The host sends
// crawlers to it (Roxyon hosting: Domains.SiteOptions.seo_prerender).
// 2026-12-18 (GEO): a site is JavaScript, and most bots and every AI agent read the files they fetch without running
// it. So every `lm build` now ALSO writes plain, host-independent files built from the same data (src/seo.json
// routes, config.json project_info: nothing new to fill in):
// - llms.txt        the map: site, one line per page with its address and description, links to the files below
// - llms-full.txt   the text of every page in one file
// - md/<route>.md   one page as markdown (md/index.md for the home page)
// - <route>.html    a static copy of the page shell with THAT route's <title>, description, canonical, Open Graph,
//                   JSON-LD and a <noscript> copy of its text — for crawlers that fetch the HTML and do not run JS.
//                   (files/build_serverless/.htaccess rewrites /route to route.html; nginx hosts: try_files $uri $uri.html.)
// The project's own src/robots.txt, src/sitemap.xml, src/seo.php, src/llms.txt, src/llms-full.txt, src/md/ and
// src/<route>.html always win (they were copied already).
const fs = require("fs");
const path = require("path");

const SKIP_VIEW = /^(_|404|index$|layout|header|footer|nav)|(\s|copy|_bu|_old|backup|\.bak|test)/i;

// AI assistants, answer engines and their crawlers: allowed to read the site (a * rule already allows them; naming
// them makes the intent explicit and is what agent directories look for).
const AI_AGENTS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "anthropic-ai",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot",
  "meta-externalagent", "Amazonbot", "cohere-ai", "DuckAssistBot", "MistralAI-User", "Bytespider",
];

function siteUrl(config, seo) {
  const pick = [seo && seo.site, config && config.site, config && config.domain, config && config.project_info && config.project_info.WebsiteURL];
  for (const v of pick) {
    if (typeof v !== "string" || !v.trim()) continue;
    const s = /^https?:\/\//i.test(v.trim()) ? v.trim() : "https://" + v.trim();
    try {
      const u = new URL(s);
      if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return u.origin;
    } catch (e) {}
  }
  return "";
}

/** Top-level page views: src/views/<name>.view, minus partials, backups and copies; "home" is "/". */
function pageRoutes(projectPath) {
  const dir = path.join(projectPath, "src", "views");
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".view")) continue;
    const name = f.slice(0, -5);
    if (SKIP_VIEW.test(name) || !/^[a-z0-9][a-z0-9_-]*$/i.test(name)) continue;
    out.push(name === "home" ? "" : name);
  }
  return [...new Set(out)].sort((a, b) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)));
}

function readJson(file) {
  try {
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    return j && typeof j === "object" ? j : null;
  } catch (e) {
    return null;
  }
}

const words = (s) => String(s).replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A seo.json value can be a plain string or { en: "...", ar: "..." }; body may hold small HTML. One plain line. */
function plain(v) {
  if (v == null) return "";
  if (typeof v === "object") v = v.en || v.ar || Object.values(v)[0] || "";
  return String(v)
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** The seo.json settings both writers use (what writeSeoFiles puts in seo.json, what the GEO files are built from). */
/** What src/index.html already says about the site. */
function shellHead(projectPath) {
  let html = "";
  try { html = fs.readFileSync(path.join(projectPath, "src", "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, ""); } catch (e) { }
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const tag = (html.match(/<meta\b[^>]*>/gi) || []).find((m) => /\bname\s*=\s*["']description["']/i.test(m)) || "";
  const desc = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  const text = (v) => { const t = plain(v); return /[{}]/.test(t) ? "" : t; };
  return { title: title ? text(title[1]) : "", description: desc ? text(desc[1] || desc[2]) : "" };
}

function seoCfg(projectPath, config) {
  const own = readJson(path.join(projectPath, "src", "seo.json")) || {};
  const info = (config && config.project_info) || {};
  const site = siteUrl(config, own);
  const views = pageRoutes(projectPath);
  // The page's own <title> and description count when no config names the site: without them the built page came out
  // with an EMPTY <title> (2.14.0 to 2.14.3).
  const page = shellHead(projectPath);
  const name = own.name || info.Title || page.title.split(/\s*(?:\||:| [-–—] )\s*/)[0] || (site ? new URL(site).hostname : "");
  const defaults = {};
  for (const r of views) defaults[r] = { title: r === "" ? (info.Title || page.title || name) : `${words(r)} | ${name}` };
  const meta = info.MetaTags || {};
  return {
    site,
    name,
    title: own.title || info.Title || page.title || name,
    description: own.description || info.Description || page.description || "",
    image: own.image || meta["og:image"] || meta.image || "",
    lang: own.lang || "en",
    routes: Object.assign(defaults, own.routes || {}),
    views,
  };
}

/**
 * Writes the files into the build output `dest`. Returns what it did, for the build log and tests.
 * The project's own src/robots.txt, src/sitemap.xml and src/seo.php always win (they were copied already).
 */
function writeSeoFiles(projectPath, dest, config) {
  const src = (f) => path.join(projectPath, "src", f);
  const cfg = seoCfg(projectPath, config);
  const own = readJson(src("seo.json")) || {};
  const { site, name } = cfg;
  const routes = cfg.views;
  const done = { site, robots: false, sitemap: false, seo: false, pages: routes.length };

  if (!fs.existsSync(src("robots.txt"))) {
    const lines = [
      "# Every page of this site has a plain-text copy for AI assistants: /llms.txt (map) and /llms-full.txt (all pages).",
      "User-agent: *",
      "Allow: /",
      "",
      "# AI assistants and answer engines",
    ];
    for (const ua of AI_AGENTS) lines.push("User-agent: " + ua, "Allow: /", "");
    if (site) lines.push("Sitemap: " + site + "/sitemap.xml");
    fs.writeFileSync(path.join(dest, "robots.txt"), lines.join("\n").replace(/\n+$/, "") + "\n");
    done.robots = true;
  }
  if (!fs.existsSync(src("sitemap.xml"))) {
    const target = path.join(dest, "sitemap.xml");
    const fixed = Object.keys(own.routes || {}).map((r) => r.replace(/^\/+|\/+$/g, "")).filter((r) => !r.includes(":"));
    const all = [...new Set([...routes, ...fixed])];
    if (site) {
      const day = new Date().toISOString().slice(0, 10);
      fs.writeFileSync(
        target,
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          all.map((r) => `  <url><loc>${xml(site + "/" + r)}</loc><lastmod>${day}</lastmod></url>`).join("\n") +
          "\n</urlset>\n"
      );
      done.sitemap = true;
    } else if (fs.existsSync(target)) {
      fs.unlinkSync(target); // a sitemap without the site's address would list someone else's pages
    }
  }
  if (!fs.existsSync(src("seo.php"))) {
    const seo = {
      site,
      name,
      title: cfg.title,
      description: cfg.description,
      image: cfg.image,
      lang: cfg.lang,
      routes: cfg.routes,
    };
    fs.copyFileSync(path.join(__dirname, "files", "seo", "seo.php"), path.join(dest, "seo.php"));
    fs.writeFileSync(path.join(dest, "seo.json"), JSON.stringify(seo, null, 2) + "\n");
    done.seo = true;
  }
  return done;
}

/** Every fixed route (no :param / *) with the text a bot or an agent needs. Home ("") first. */
function geoPages(cfg) {
  const map = {};
  for (const k of Object.keys(cfg.routes || {})) {
    const r = k.replace(/^\/+|\/+$/g, "");
    if (r.includes(":") || r.includes("*")) continue; // item pages: seo.php reads them from Base at request time
    map[r] = cfg.routes[k];
  }
  const list = [...new Set([...cfg.views.filter((r) => r in map), ...Object.keys(map)])].sort((a, b) =>
    a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)
  );
  return list.map((r) => {
    const o = map[r] || {};
    const title = plain(o.title) || (r === "" ? cfg.title : words(r) + (cfg.name ? " | " + cfg.name : ""));
    return {
      route: r,
      url: cfg.site + "/" + r,
      path: "/" + r,
      title,
      description: plain(o.description || cfg.description || ""),
      body: plain(o.body),
      type: String(o.type || "website").toLowerCase(),
      image: o.image || cfg.image || "",
      label: plain(o.label) || (r === "" ? cfg.name || "Home" : words(r)),
    };
  });
}

function llmsTxt(cfg, pages) {
  const L = ["# " + (cfg.name || "Website")];
  const desc = plain(cfg.description);
  if (desc) L.push("", "> " + desc);
  L.push("");
  if (cfg.site) L.push("Site: " + cfg.site);
  if (cfg.lang) L.push("Language: " + cfg.lang);
  L.push("", "## Pages", "");
  for (const p of pages) L.push("- [" + p.label + "](" + (cfg.site ? p.url : p.path) + ")" + (p.description ? ": " + p.description : ""));
  L.push("", "## For AI assistants and answer engines", "");
  L.push("- [Full text of every page](" + cfg.site + "/llms-full.txt)");
  L.push("- [Sitemap](" + cfg.site + "/sitemap.xml)");
  L.push("- [Page metadata (JSON)](" + cfg.site + "/seo.json)");
  L.push("- Every page also has a markdown copy: /md/<page>.md");
  return L.join("\n") + "\n";
}

function llmsFull(cfg, pages) {
  const out = ["# " + (cfg.name || "Website")];
  const desc = plain(cfg.description);
  if (desc) out.push("", "> " + desc);
  if (cfg.site) out.push("", "Site: " + cfg.site);
  for (const p of pages) {
    out.push("", "", "---", "", "# " + p.title, "", "URL: " + (cfg.site ? p.url : p.path));
    if (p.description) out.push("", p.description);
    if (p.body) out.push("", p.body);
  }
  return out.join("\n").replace(/\n+$/, "") + "\n";
}

function mdPage(cfg, p) {
  const L = ["# " + p.title, "", "URL: " + (cfg.site ? p.url : p.path)];
  if (p.description) L.push("", "> " + p.description);
  if (p.body) L.push("", p.body);
  return L.join("\n") + "\n";
}

function putMeta(html, attr, name, value) {
  if (!value) return html;
  const safe = String(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("<meta\\b[^>]*\\b" + attr + "\\s*=\\s*[\"']" + safe + "[\"'][^>]*>", "i");
  const tag = "<meta " + attr + '="' + name + '" content="' + esc(value) + '">';
  return re.test(html) ? html.replace(re, tag) : html.replace(/<\/head>/i, "    " + tag + "\n</head>");
}

function putLink(html, rel, href, extra) {
  if (!href) return html;
  const re = new RegExp("<link\\b[^>]*\\brel\\s*=\\s*[\"']" + rel + "[\"'][^>]*>", "i");
  const tag = '<link rel="' + rel + '"' + (extra ? " " + extra : "") + ' href="' + esc(href) + '">';
  return re.test(html) ? html.replace(re, tag) : html.replace(/<\/head>/i, "    " + tag + "\n</head>");
}

/** The page shell with this route's head tags, JSON-LD and a <noscript> copy of its text. */
function routeHtml(shell, cfg, p, mdHref) {
  let out = String(shell);
  const t = esc(p.title);
  // No title known: the one the page has stays, never an empty one.
  if (!t) { }
  else if (/<title[^>]*>[\s\S]*?<\/title>/i.test(out)) out = out.replace(/<title[^>]*>[\s\S]*?<\/title>/i, "<title>" + t + "</title>");
  else out = out.replace(/<\/head>/i, "    <title>" + t + "</title>\n</head>");
  out = putMeta(out, "name", "description", p.description);
  out = putMeta(out, "property", "og:title", p.title);
  out = putMeta(out, "property", "og:description", p.description);
  out = putMeta(out, "property", "og:type", p.type === "product" ? "product" : p.type === "article" ? "article" : "website");
  if (cfg.site) {
    out = putMeta(out, "property", "og:url", p.url);
    out = putLink(out, "canonical", p.url);
  }
  if (p.image) out = putMeta(out, "property", "og:image", p.image);
  out = putMeta(out, "name", "twitter:card", p.image ? "summary_large_image" : "summary");
  if (mdHref) out = putLink(out, "alternate", mdHref, 'type="text/markdown"');
  const ld = {
    "@context": "https://schema.org",
    "@type": p.type === "product" ? "Product" : p.type === "article" ? "Article" : "WebPage",
    name: p.title,
    url: cfg.site ? p.url : p.path,
    inLanguage: cfg.lang,
  };
  if (p.description) ld.description = p.description;
  if (p.image) ld.image = p.image;
  if (cfg.site) ld.isPartOf = { "@type": "WebSite", name: cfg.name || "", url: cfg.site };
  out = out.replace(/<\/head>/i, '    <script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>\n</head>");
  const ns =
    "<noscript><main><h1>" + esc(p.title) + "</h1>" +
    (p.description ? "<p>" + esc(p.description) + "</p>" : "") +
    (p.body ? "<p>" + esc(p.body) + "</p>" : "") +
    "</main></noscript>";
  out = out.replace(/<\/body>/i, "    " + ns + "\n</body>");
  return out;
}

/**
 * The GEO files (2026-12-18): llms.txt, llms-full.txt, md/<route>.md and <route>.html (plus the home page's own
 * head tags in index.html). Called by the build AFTER index.html is written, because it reads that shell.
 */
function writeGeoFiles(projectPath, dest, config) {
  const src = (f) => path.join(projectPath, "src", f);
  const cfg = seoCfg(projectPath, config);
  const pages = geoPages(cfg);
  const done = { pages: pages.length, llms: false, full: false, md: 0, html: 0 };

  if (!fs.existsSync(src("llms.txt"))) {
    fs.writeFileSync(path.join(dest, "llms.txt"), llmsTxt(cfg, pages));
    done.llms = true;
  }
  if (!fs.existsSync(src("llms-full.txt"))) {
    fs.writeFileSync(path.join(dest, "llms-full.txt"), llmsFull(cfg, pages));
    done.full = true;
  }
  if (!fs.existsSync(src("md"))) {
    const mdDir = path.join(dest, "md");
    fs.mkdirSync(mdDir, { recursive: true });
    for (const p of pages) {
      fs.writeFileSync(path.join(mdDir, (p.route || "index") + ".md"), mdPage(cfg, p));
      done.md++;
    }
  }
  const shellFile = path.join(dest, "index.html");
  const shell = fs.existsSync(shellFile) ? fs.readFileSync(shellFile, "utf8") : "";
  if (shell && /<\/head>/i.test(shell)) {
    for (const p of pages) {
      const mdHref = "/md/" + (p.route || "index") + ".md";
      if (p.route === "") {
        fs.writeFileSync(shellFile, routeHtml(shell, cfg, p, mdHref));
        done.html++;
        continue;
      }
      const file = path.join(dest, p.route + ".html");
      if (fs.existsSync(src(p.route + ".html")) || fs.existsSync(file)) continue; // the project's own page wins
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, routeHtml(shell, cfg, p, mdHref));
      done.html++;
    }
  }
  return done;
}

/**
 * config.json "reader": true (or the reader's address, or {"php": "<address>"} for PHP hosting): the server sends robots to the page reader (lib/reader, `lm reader`).
 * The rule goes into the built .htaccess, unless the project ships its own, and nginx-reader.conf lands beside config.json.
 * Off by default: a rule that points at a reader nobody runs would give robots an error.
 */
function writeReaderRules(projectPath, dest, config) {
  const want = config && config.reader;
  if (!want) return "";
  const rules = require("./reader/rules.js");
  const php = typeof want === "object" && !!want.php;
  const at = want === true || want.php === true ? rules.READER : rules.address(php ? want.php : want);
  if (!at) return 'config.json "reader" is not an address: use true, or "http://127.0.0.1:3120". No robot rules were written.';
  fs.writeFileSync(path.join(projectPath, "nginx-reader.conf"), rules.nginx(at));
  if (php) fs.writeFileSync(path.join(dest, "reader.php"), rules.php(at));
  const f = path.join(dest, ".htaccess"), mark = "# /about -> /about.html";
  if (fs.existsSync(path.join(projectPath, "src", ".htaccess"))) return "This project has its own .htaccess: add the rule that `lm reader --" + (php ? "php " + at : "apache") + "` prints. For nginx: nginx-reader.conf.";
  const now = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
  if (!now.includes(mark)) return "";
  fs.writeFileSync(f, now.replace(mark, () => (php ? rules.apachePhp() : rules.apache(at)) + "\n" + mark));
  return "";
}

module.exports = { writeReaderRules, writeSeoFiles, writeGeoFiles, siteUrl, pageRoutes, seoCfg, geoPages };
