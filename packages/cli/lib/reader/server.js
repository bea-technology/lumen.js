"use strict";
// The page reader as a service: the load balancer sends robots and link previews here, people never pass through it.
//   RENDER_SITES="site.com www.site.com"    the names it answers for; nothing else is ever opened. Or, one per line in
//   RENDER_HOSTS=/etc/roxyon-render/hosts   a file, which may change while it runs ("http://name:port" for a site without https)
//   RENDER_CACHE=/var/cache/roxyon-render   finished pages, kept over restarts
// A page is read again when it is older than FRESH; until then, and while it is being read again, the kept one answers at
// once. Whatever goes wrong here, the robot gets exactly what the site itself sends, as without this service.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const puppeteer = require(process.env.PUPPETEER || "puppeteer-core"), { render } = require("./render.js");
const E = process.env, HOSTS = E.RENDER_HOSTS || "/etc/roxyon-render/hosts", DIR = E.RENDER_CACHE || "/var/cache/roxyon-render";
const FRESH = (Number(E.RENDER_FRESH_H) || 2) * 36e5, AT_ONCE = Number(E.RENDER_AT_ONCE) || 2, SITE_MAX = Number(E.RENDER_SITE_MAX) || 500;
fs.mkdirSync(DIR, { recursive: true });
// name (with its port, if it has one) -> the address its pages are read from
const hosts = () => new Map((E.RENDER_SITES ? E.RENDER_SITES.split(/[\s,]+/) : fs.readFileSync(HOSTS, "utf8").split("\n")).map((l) => l.replace(/#.*/, "").trim().toLowerCase().replace(/\/+$/, "")).filter(Boolean).map((l) => [l.replace(/^https?:\/\//, ""), /^http:\/\//.test(l) ? l : "https://" + l.replace(/^https:\/\//, "")]));
const org = (host) => hosts().get(host) || "https://" + host;
const say = (...a) => console.log(new Date().toISOString(), ...a);

// ---- the browsers: each reads one page at a time, and is replaced when it dies, hangs or has read 200 pages ----
const slots = Array.from({ length: AT_ONCE }, () => ({ b: null, read: 0, busy: false })), line = [];
const drop = (s) => { const b = s.b; s.b = null; s.read = 0; if (b) { const p = b.process(); b.close().catch(() => {}); setTimeout(() => { try { p && p.kill("SIGKILL"); } catch (e) { /* gone */ } }, 2000); } };
const turn = (now) => new Promise((ok) => { const s = slots.find((x) => !x.busy); if (s) { s.busy = true; ok(s); } else if (now) line.unshift(ok); else line.push(ok); });
const free = (s) => { const n = line.shift(); if (n) n(s); else s.busy = false; };
async function chrome(s) {
  if (s.b && (!s.b.connected || s.read >= 200)) drop(s);
  if (!s.b) s.b = await puppeteer.launch({ executablePath: E.CHROME || require("./chrome.js")(), headless: "new", timeout: 20000, args: ["--disable-dev-shm-usage", "--disable-gpu", "--no-first-run", ...(E.CHROME_ARGS || "").split(" ").filter(Boolean)] });
  s.read++; return s.b;
}
// Nothing may hang a robot: a new window gets 4 seconds and a page 20, then the browser is replaced and the page tried again.
async function open(s, url) {
  for (let i = 0; ; i++) {
    let t, t2, stage = ""; const t0 = Date.now();
    const late = new Promise((_, no) => { t = setTimeout(() => no(new Error("took too long at " + stage)), 20000); t2 = setInterval(() => { if (/window|tab|setup/.test(stage) && Date.now() - since > 4000) no(new Error("stuck at " + stage)); }, 500); });
    let since = t0;
    try { return await Promise.race([chrome(s).then((b) => render(b, url, { lang: E.RENDER_LANG, at: (x) => { stage = x; since = Date.now(); } })), late]); }
    catch (e) { drop(s); if (i > 1 || Date.now() - t0 > 19000) throw e; say("again", url, e.message); } finally { clearTimeout(t); clearInterval(t2); }
  }
}

// ---- kept pages ----
const home = (host) => path.join(DIR, host.replace(/:/g, "_"));
const file = (host, p) => path.join(home(host), crypto.createHash("sha1").update(p).digest("hex") + ".json");
const kept = (host, p) => { try { return JSON.parse(fs.readFileSync(file(host, p), "utf8")); } catch (e) { return null; } };
const all = (host) => { try { return fs.readdirSync(home(host)).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(home(host), f), "utf8")); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
// Addresses the site itself names: in its own sitemap, or linked from a page that was read.
const known = new Map();
const know = (host, p) => { if (!known.has(host)) known.set(host, new Set(all(host).filter((k) => k.status === 200).flatMap((k) => (k.links || []).map((l) => { try { return tidy(new URL(l)); } catch (e) { return ""; } })))); if (p) known.get(host).add(p); return known.get(host); };
const linked = (host, p) => know(host).has(p);
const files = (host) => { try { return fs.readdirSync(home(host)).length; } catch (e) { return 0; } };
const doing = new Map();
function make(host, p, now) {
  const k = host + p; if (doing.has(k)) return doing.get(k);
  const job = (async () => {
    const slot = await turn(now);
    try {
      const r = await open(slot, org(host) + p);
      const was = kept(host, p);
      // "Not here" said with a normal answer: nothing links to this address and it shows the same as an address that cannot
      // exist beside it. A search engine must hear that as 404.
      if (r.status === 200 && p !== "/" && !linked(host, p)) {
        const none = p.replace(/[^/]*$/, "rx-no-such-page"); const t = p === none ? null : await open(slot, org(host) + none).catch(() => null);
        if (t && t.status < 500 && t.sum === r.sum && (kept(host, "/") || {}).status === 200) r.status = 404;
      }
      // An empty or failed reading never replaces a good one.
      if ((r.status === 200 && r.words < 5) || r.status >= 500) { say("poor", k, r.status, r.words); return was; }
      const x = { path: p, at: Date.now() - (r.status === 404 ? FRESH - 36e5 : 0), status: r.status, moved: r.moved, words: r.words, title: r.title, links: r.links, html: r.html };
      fs.mkdirSync(home(host), { recursive: true });
      const f = file(host, p); fs.writeFileSync(f + ".new", JSON.stringify(x)); fs.renameSync(f + ".new", f);
      say("read", k, r.status, r.words + " words", r.ms + "ms"); return x;
    } catch (e) { say("fail", k, e.message); return kept(host, p); } finally { free(slot); }
  })().finally(() => doing.delete(k));
  doing.set(k, job); return job;
}

// ---- what a robot gets ----
const tidy = (u) => { const q = new URLSearchParams([...u.searchParams].filter(([k]) => !/^(utm_|fbclid|gclid|igsh|ref$|_)/i.test(k))); const p = u.pathname.replace(/\/+$/, "") || "/"; return p + (String(q) ? "?" + q : ""); };
async function same(req, res, host) {   // the site's own answer, untouched
  const r = await fetch(org(host) + req.url, { headers: { "x-rx-render": "1", "user-agent": req.headers["user-agent"] || "" }, redirect: "manual", signal: AbortSignal.timeout(15000) });
  const h = {}; for (const k of ["content-type", "location", "cache-control", "last-modified", "etag"]) if (r.headers.get(k)) h[k] = r.headers.get(k);
  res.writeHead(r.status, h); res.end(req.method === "HEAD" ? "" : Buffer.from(await r.arrayBuffer()));
}
const x = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
async function sitemap(req, res, host) {   // the site's own list and every page found by reading it
  const own = await fetch(org(host) + "/sitemap.xml", { headers: { "x-rx-render": "1" }, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  if (/<sitemapindex/i.test(own)) return same(req, res, host);
  const at = new Map([...own.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => [m[1].replace(/&amp;/g, "&").replace(/(.)\/$/, "$1"), ""]));
  const base = ([...at.keys()][0] && new URL([...at.keys()][0]).origin) || org(host), bad = new Set();
  for (const p of all(host)) { const u = (base + p.path).replace(/(.)\/$/, "$1"); if (p.status === 200 && !p.path.includes("?") && (p.path === "/" || linked(host, p.path))) at.set(u, new Date(p.at).toISOString().slice(0, 10)); else if (p.status !== 200) bad.add(u); }
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...at].filter(([u]) => !bad.has(u)).map(([u, d]) => `  <url><loc>${x(u)}</loc>${d ? `<lastmod>${d}</lastmod>` : ""}</url>`).join("\n") + "\n</urlset>\n";
  res.writeHead(200, { "content-type": "application/xml; charset=utf-8" }); res.end(body);
}
http.createServer(async (req, res) => {
  // Apache's [P] rule cannot keep the visitor's Host, it sends it as X-Forwarded-Host; reader.php on another server does too,
  // through a name of the reader's own (READER_NAME).
  let host = String(req.headers.host || "").toLowerCase();
  if (!hosts().has(host) && (/^(localhost|[\d.]+|\[.*\])(:\d+)?$/.test(host) || (E.READER_NAME && host === E.READER_NAME.toLowerCase()))) host = String(req.headers["x-forwarded-host"] || "").split(",")[0].trim().toLowerCase();
  if (!hosts().has(host)) host = host.replace(/:\d+$/, "");
  if (req.url === "/_render/health") { res.writeHead(200); return res.end("ok"); }
  try {
    if (!hosts().has(host)) { res.writeHead(421); return res.end(); }
    const u = new URL(req.url, org(host));
    if (!/^(GET|HEAD)$/.test(req.method)) { res.writeHead(405); return res.end(); }
    if (u.pathname === "/sitemap.xml") return await sitemap(req, res, host);
    if (/\.[a-z0-9]{2,5}$/i.test(u.pathname)) return await same(req, res, host);
    const p = tidy(u); let k = kept(host, p);
    // Made-up addresses must not fill the queue or the disk.
    if (!k && (line.length > 30 || p.length > 300 || (!linked(host, p) && files(host) > 4 * SITE_MAX))) return await same(req, res, host);
    if (!k) k = await Promise.race([make(host, p, true), new Promise((r) => setTimeout(r, 14000))]);
    else {
      const age = Date.now() - k.at, preview = /facebook|facebot|meta-external|whatsapp|twitterbot|telegram|linkedin|slack|discord|skype|pinterest/i.test(req.headers["user-agent"] || "");
      // A link someone is sharing now shows the page as it is now: read again if it is older than 2 minutes, the kept one
      // answers when that takes over 6 seconds. A search engine gets the kept page at once and a newer one next time.
      if (preview && age > 12e4) k = (await Promise.race([make(host, p, true), new Promise((r) => setTimeout(r, 6000))])) || k;
      else if (age > 6e5) make(host, p);
    }
    if (!k) return await same(req, res, host);
    if (k.status === 302 && k.moved) { res.writeHead(302, { location: k.moved }); return res.end(); }
    res.writeHead(k.status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", vary: "User-Agent", "last-modified": new Date(k.at).toUTCString() });
    res.end(req.method === "HEAD" ? "" : k.html);
  } catch (e) { say("error", host, req.url, e.message); if (!res.headersSent) await same(req, res, host).catch(() => { res.writeHead(502); res.end(); }); }
}).listen(Number(E.PORT) || 3120, E.BIND || "127.0.0.1", () => say("listening"));

process.on("unhandledRejection", (e) => say("loose", e && e.message));
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { slots.forEach(drop); setTimeout(() => process.exit(0), 500); });

// ---- every page of every site is read ahead, so a robot or a shared link never waits ----
async function walk(host) {
  const seen = new Set(["/"]), todo = ["/"]; let made = 0;
  const add = (l) => { try { const u = new URL(l, org(host)), p = tidy(u); if (u.host.replace(/^www\./, "") === host.replace(/^www\./, "") && !/\.[a-z0-9]{2,5}$/i.test(u.pathname) && !u.search && !seen.has(p) && seen.size < SITE_MAX) { seen.add(p); todo.push(p); know(host, p); } } catch (e) {} };
  const own = await fetch(org(host) + "/sitemap.xml", { headers: { "x-rx-render": "1" }, signal: AbortSignal.timeout(8000) }).then((r) => r.text()).catch(() => "");
  for (const m of own.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) add(m[1].replace(/&amp;/g, "&"));
  for (let p; (p = todo.shift());) { let k = kept(host, p); if (!k || Date.now() - k.at > FRESH) { k = await make(host, p); made++; } if (k && k.status === 200) (k.links || []).forEach(add); }
  if (made) say("walked", host, seen.size, "pages,", made, "read");
}
async function round() { for (const h of hosts().keys()) await walk(h).catch((e) => say("walk", h, e.message)); setTimeout(round, 15 * 6e4); }
if (E.RENDER_WALK !== "0") setTimeout(round, 3000);
