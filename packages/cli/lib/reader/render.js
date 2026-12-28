"use strict";
// One LumenJS page as finished HTML, for everything that reads a site without running it: search engines, link previews
// (WhatsApp, Facebook, X), AI assistants. A real browser opens the page the way a visitor does, waits until its data has
// arrived, and what is on the screen becomes the answer. Nothing to fill in per site.
//   const r = await render(browser, 'https://site.com/dress/M-001')  ->  { status, html, title, words, links, ms }
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 RoxyonRender/1.0";
const SKIP = new Set(["image", "media", "font", "websocket", "manifest", "ping"]);
const QUIET = 600, MAX = 12000;

async function render(browser, url, opt = {}) {
  const t0 = Date.now(), at = opt.at || (() => {}); at("window"); const ctx = await browser.createBrowserContext(); at("tab"); const page = await ctx.newPage(); at("setup");
  try {
    await page.setUserAgent(UA);
    await page.setViewport({ width: 1280, height: 1600 });
    let open = 0, last = Date.now();
    await page.setRequestInterception(true);
    const mine = new Set();
    page.on("request", (r) => {
      if (SKIP.has(r.resourceType()) || /google-analytics|googletagmanager|doubleclick|facebook\.net|clarity\.ms|hotjar/.test(r.url())) return r.abort().catch(() => {});
      mine.add(r); open++; last = Date.now();
      // The mark keeps the load balancer from sending this visit back to the renderer. On the page itself only: on a call
      // to another host it would be a header that host never allowed, and the browser would drop the call.
      r.continue(r.isNavigationRequest() && r.frame() === page.mainFrame() ? { headers: { ...r.headers(), "x-rx-render": "1", "accept-language": opt.lang || "en" } } : {}).catch(() => {});
    });
    const end = (r) => { if (mine.delete(r)) { open--; last = Date.now(); } };
    page.on("requestfinished", end); page.on("requestfailed", end);
    at("load"); const first = await page.goto(url, { waitUntil: "domcontentloaded", timeout: MAX });
    const code = first ? first.status() : 502, raw = first ? await first.text().catch(() => "") : "";
    const head = {}; for (const m of raw.matchAll(/<meta\b[^>]*>/gi)) { const k = /\b(?:name|property)\s*=\s*["']([^"']+)/i.exec(m[0]), v = /\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i.exec(m[0]); if (k && v) head[k[1].toLowerCase()] = v[1] ?? v[2]; }
    head.title = ((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(raw) || [])[1] || "").replace(/\s+/g, " ").trim();
    at("wait");
    // Quiet = nothing on its way and the text has stopped growing.
    let len = -1, still = 0;
    while (Date.now() - t0 < MAX) {
      await new Promise((r) => setTimeout(r, 150));
      const n = await page.evaluate(() => (document.body ? document.body.innerText.length : 0)).catch(() => -1);
      still = n === len ? still + 150 : 0; len = n;
      if (still >= QUIET && open <= 0 && Date.now() - last >= QUIET) break;
      if (n > 200 && still >= 2500) break;   // words are there; something (a live feed, a counter) never goes quiet
    }
    at("take"); const out = await page.evaluate(read, url, head);
    return { status: code >= 400 ? code : out.missing ? 404 : out.moved ? 302 : 200, ms: Date.now() - t0, ...out };
  } finally { at("close"); await Promise.race([ctx.close().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]); }
}

/** Runs in the page: tidy it, complete its head from what it shows, and hand it over. */
function read(asked, head) {
  const d = document, one = (q) => d.querySelector(q), clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const shown = (e) => { const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && !!e.getClientRects().length; };
  const path = location.pathname.replace(/\/+$/, "") || "/", want = new URL(asked).pathname.replace(/\/+$/, "") || "/";
  const tx = d.createElement("textarea"), plain = (v) => { tx.innerHTML = v || ""; return clean(tx.value); };
  // The page sent the visitor elsewhere: to "not found" or to the front page = there is no such page.
  const front = want === "/" || /^\/(en|ar)$/.test(want);   // a front page that picks the language is still the front page
  const gone = !front && path !== want && (path === "/" || /^\/(en|ar)$/.test(path)), missing = gone || (/^\/(\w\w\/)?(notfound|404)$/.test(path) && path !== want);
  const moved = !missing && !front && path !== want ? location.origin + path + location.search : "";
  const text = clean(d.body.innerText);
  const h1 = clean((["h1", "main h2, article h2", "h2"].map((q) => [...d.querySelectorAll(q)].find(shown)).find(Boolean) || {}).innerText).slice(0, 110);
  const paras = [...d.querySelectorAll("main p, article p, p, li")].filter(shown).map((p) => clean(p.innerText)).filter((t) => t.length > 50);
  // What stands around the heading (a product's name, price, sizes) says more about the page than its first long sentence.
  const near = () => {
    const h = [...d.querySelectorAll("h1")].find(shown); if (!h) return "";
    for (let e = h.parentElement; e && e !== d.body; e = e.parentElement) {
      const t = clean(e.innerText), i = t.indexOf(h1), rest = clean(i < 0 ? t : t.slice(i + h1.length));
      if (rest.length >= 80) return rest;
    }
    return "";
  };
  const pics = [...d.querySelectorAll("main img, article img, img")].filter((i) => shown(i) && /^https?:/.test(i.currentSrc || i.src) && i.getBoundingClientRect().width >= 200);
  // An inner page that still carries what the site's one index.html says gets its own words, from what it shows.
  const inner = path !== "/" && !/^\/(en|ar)$/.test(path), site = clean((one('meta[property="og:site_name"]') || {}).content);
  const bare = (now, key) => !clean(now) || (inner && clean(now) === plain(head[key]));
  const meta = (attr, name, value) => {
    let m = one(`meta[${attr}="${name}"]`);
    if (!value || !bare(m && m.content, name)) return;
    if (!m) { m = d.createElement("meta"); m.setAttribute(attr, name); d.head.appendChild(m); }
    m.content = value;
  };
  if (h1 && bare(d.title, "title")) d.title = h1 + (site && !h1.includes(site) ? " | " + site : "");
  meta("name", "description", (near() || clean(paras[0])).slice(0, 200).replace(/\s\S*$/, ""));
  meta("property", "og:title", clean(d.title)); meta("property", "og:description", clean((one('meta[name="description"]') || {}).content));
  if (pics[0]) { meta("property", "og:image", pics[0].currentSrc || pics[0].src); meta("name", "twitter:image", pics[0].currentSrc || pics[0].src); }
  meta("property", "og:url", location.origin + path); meta("name", "twitter:card", "summary_large_image");
  // One address per page: the name the site calls itself by (with or without www), never both.
  let home = location.origin; for (const v of [(one('link[rel="canonical"]') || {}).href, head["og:url"]]) try { const u = new URL(v); if (u.hostname.replace(/^www\./, "") === location.hostname.replace(/^www\./, "")) { home = u.origin; break; } } catch (e) { /* none */ }
  let can = one('link[rel="canonical"]'); if (!can) { can = d.createElement("link"); can.rel = "canonical"; d.head.appendChild(can); can.href = home + path; }
  else if (inner && new URL(can.href).pathname === "/") can.href = home + path;
  const ou = one('meta[property="og:url"]'); if (ou) ou.content = can.href;
  const links = new Set([...d.querySelectorAll("a[href]")].map((a) => a.href.split("#")[0]).filter((h) => h.startsWith(location.origin)));
  d.querySelectorAll("script:not([type='application/ld+json']), noscript, link[rel='preload'], link[rel='modulepreload'], template").forEach((n) => n.remove());
  // Hidden pieces (menus, dialogs) stay in the page but never count as its words.
  const html = "<!DOCTYPE html>\n" + d.documentElement.outerHTML;
  return { missing, moved, sum: text.replaceAll(decodeURIComponent(want.split("/").pop() || "-"), ""), title: clean(d.title), description: clean((one('meta[name="description"]') || {}).content), image: (one('meta[property="og:image"]') || {}).content || "", words: text ? text.split(" ").length : 0, links: [...links], html };
}

module.exports = { render, UA };
