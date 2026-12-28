"use strict";
// The page reader's own rules: who is a robot, which names it answers for, and what a build writes.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path"), http = require("http");
const LIB = path.join(__dirname, "..", "lib"), rules = require(path.join(LIB, "reader", "rules.js"));
const { writeReaderRules } = require(path.join(LIB, "seo-files.js"));
const re = new RegExp(/"~\*(\(.*\))"/.exec(rules.nginx())[1], "i");

test("robots match, people never do", () => {
  for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "facebookexternalhit/1.1", "WhatsApp/2.23.20.0", "TelegramBot (like TwitterBot)", "GPTBot/1.2", "ClaudeBot/1.0", "PerplexityBot/1.0", "Pinterest/0.2 (+https://www.pinterest.com/bot.html)"]) assert.match(ua, re, ua);
  for (const ua of ["Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/21A [FBAN/FBIOS;FBAV/430.0]", "Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36 Instagram 300.0", "Mozilla/5.0 (iPhone) [Pinterest/iOS]", "Mozilla/5.0 (X11) Chrome/131.0.0.0 Safari/537.36 RoxyonRender/1.0"]) assert.doesNotMatch(ua, re, ua);
});

test("a build writes the rules only when config.json asks for the reader", () => {
  const mk = () => { const p = fs.mkdtempSync(path.join(os.tmpdir(), "lmrd-")); fs.mkdirSync(path.join(p, "src")); fs.mkdirSync(path.join(p, "dist")); fs.copyFileSync(path.join(LIB, "files", "build_serverless", ".htaccess"), path.join(p, "dist", ".htaccess")); return p; };
  const read = (p, f) => fs.readFileSync(path.join(p, f), "utf8");
  let p = mk(); writeReaderRules(p, path.join(p, "dist"), {});
  assert.ok(!/googlebot/.test(read(p, "dist/.htaccess")) && !fs.existsSync(path.join(p, "nginx-reader.conf")));
  writeReaderRules(p, path.join(p, "dist"), { reader: true });
  const h = read(p, "dist/.htaccess");
  assert.ok(h.indexOf("googlebot") > h.indexOf("RewriteEngine On") && h.indexOf("googlebot") < h.indexOf("/$1.html"));
  assert.match(h, /RewriteRule \^\(\.\*\)\$ http:\/\/127\.0\.0\.1:3120\/\$1 \[P,L\]/);
  assert.match(read(p, "nginx-reader.conf"), /proxy_pass http:\/\/127\.0\.0\.1:3120;/);
  p = mk(); assert.match(writeReaderRules(p, path.join(p, "dist"), { reader: "x; evil" }), /not an address/); assert.ok(!fs.existsSync(path.join(p, "nginx-reader.conf")));
  p = mk(); fs.writeFileSync(path.join(p, "src", ".htaccess"), "own"); assert.match(writeReaderRules(p, path.join(p, "dist"), { reader: true }), /its own \.htaccess/);
});

test("PHP hosting: the build writes reader.php and a rule without a proxy", () => {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "lmrp-")), d = path.join(p, "dist"); fs.mkdirSync(d);
  fs.copyFileSync(path.join(LIB, "files", "build_serverless", ".htaccess"), path.join(d, ".htaccess"));
  assert.equal(writeReaderRules(p, d, { reader: { php: "https://reader.example.com/" } }), "");
  const h = fs.readFileSync(path.join(d, ".htaccess"), "utf8");
  assert.match(h, /RewriteCond %\{REQUEST_URI\} \(\^\/sitemap\\\.xml\$\|\/\[\^\.\/\]\*\$\)\nRewriteRule \^ reader\.php \[L\]/);
  assert.ok(!/\[P,L\]/.test(h) && h.indexOf("reader.php") < h.indexOf("/$1.html"));
  assert.match(fs.readFileSync(path.join(d, "reader.php"), "utf8"), /const READER = 'https:\/\/reader\.example\.com';/);
  assert.match(writeReaderRules(p, d, { reader: { php: "https://x'.evil/" } }), /not an address/);
});

const hasPhp = require("child_process").spawnSync("php", ["-v"]).status === 0;
test("reader.php: finished page, kept copy while the reader is away, else the site's own page", { skip: !hasPhp }, async () => {
  let up = true, asked = [];
  const reader = http.createServer((q, r) => {
    asked.push(q.headers["x-forwarded-host"] + " " + q.url);
    if (!up) { r.statusCode = 502; return r.end("down"); }
    if (q.url === "/old") { r.writeHead(302, { location: "https://s.example/new" }); return r.end(); }
    r.writeHead(q.url === "/none" ? 404 : 200, { "content-type": "text/html; charset=utf-8" }); r.end("finished " + q.url);
  }).listen(0, "127.0.0.1");
  await new Promise((ok) => reader.once("listening", ok));
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lmrx-")), port = 41000 + (process.pid % 2000);
  fs.writeFileSync(path.join(d, "reader.php"), rules.php("http://127.0.0.1:" + reader.address().port));
  fs.writeFileSync(path.join(d, "index.html"), "own home"); fs.writeFileSync(path.join(d, "about.html"), "own about"); fs.writeFileSync(path.join(path.dirname(d), "lmrx-secret.html"), "secret");
  const php = require("child_process").spawn("php", ["-S", "127.0.0.1:" + port, "reader.php"], { cwd: d, stdio: "ignore" });
  const get = (u, ua = "Googlebot") => new Promise((ok, no) => http.get({ port, host: "127.0.0.1", path: u, headers: { host: "s.example", "user-agent": ua } }, (r) => { let b = ""; r.on("data", (c) => (b += c)); r.on("end", () => ok(r.statusCode + " " + (r.headers.location || b))); }).on("error", no));
  for (let i = 0; i < 40; i++) { try { await get("/none"); break; } catch (e) { await new Promise((ok) => setTimeout(ok, 100)); } }
  try {
    assert.equal(await get("/item/5"), "200 finished /item/5");
    assert.equal(await get("/none"), "404 finished /none");
    assert.equal(await get("/old"), "302 https://s.example/new");
    asked = []; assert.equal(await get("/item/5", "WhatsApp/2"), "200 finished /item/5"); assert.deepEqual(asked, []);
    const f = fs.readdirSync(path.join(d, ".lm-reader")).filter((x) => /json$/.test(x)).map((x) => path.join(d, ".lm-reader", x)).find((x) => /item/.test(fs.readFileSync(x, "utf8")));
    const age = (s) => { const j = JSON.parse(fs.readFileSync(f, "utf8")); j.at = Math.floor(Date.now() / 1000) - s; j.body = "kept"; fs.writeFileSync(f, JSON.stringify(j)); };
    age(300); assert.equal(await get("/item/5"), "200 kept"); assert.equal(await get("/item/5", "WhatsApp/2"), "200 finished /item/5");
    assert.deepEqual(asked, ["s.example /item/5"]);
    up = false; age(9000);
    assert.equal(await get("/item/5"), "200 kept");
    assert.equal(await get("/about"), "200 own about"); assert.equal(await get("/shop/9"), "200 own home");
    assert.equal(await get("/../lmrx-secret"), "200 own home"); assert.equal(await get("/%2e%2e/lmrx-secret"), "200 own home");
    assert.match(await get("/reader.php"), /^404/);
  } finally { php.kill(); reader.close(); }
});

test("it answers only for its own names, straight or through Apache, and passes on what is not a page", async () => {
  const site = http.createServer((q, r) => { r.setHeader("x-seen", String(q.headers["x-rx-render"])); r.end("file " + q.url); }).listen(0);
  await new Promise((ok) => site.once("listening", ok));
  const name = "localhost:" + site.address().port, port = 20000 + (process.pid % 20000);
  Object.assign(process.env, { RENDER_SITES: "http://" + name + ", other.example", RENDER_CACHE: fs.mkdtempSync(path.join(os.tmpdir(), "lmrc-")), RENDER_WALK: "0", READER_NAME: "reader.example", PORT: String(port), PUPPETEER: "path" });
  require(path.join(LIB, "reader", "server.js"));
  await new Promise((ok) => setTimeout(ok, 200));
  const get = (h) => new Promise((ok) => http.get({ port, path: "/a.txt", headers: h }, (r) => { let b = ""; r.on("data", (d) => (b += d)); r.on("end", () => ok(r.statusCode + " " + b)); }));
  assert.equal(await get({ host: name }), "200 file /a.txt");
  assert.equal(await get({ host: "127.0.0.1:" + port, "x-forwarded-host": name }), "200 file /a.txt");
  assert.equal(await get({ host: "reader.example", "x-forwarded-host": name }), "200 file /a.txt");
  assert.match(await get({ host: "reader.example", "x-forwarded-host": "evil.example" }), /^421/);
  assert.match(await get({ host: "evil.example" }), /^421/);
  assert.match(await get({ host: "evil.example", "x-forwarded-host": name }), /^421/);
  site.close(); setTimeout(() => process.exit(process.exitCode || 0), 100);
});
