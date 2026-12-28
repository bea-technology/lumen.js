"use strict";
// lm reader <site> [other names]: the page reader on your own server. Search engines, link previews (WhatsApp, Facebook, X)
// and AI assistants mostly run no scripts; the server sends them here and they get the page as a person sees it.
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
const HOME = path.join(os.homedir(), ".lumenjs-reader"), DRIVER = "puppeteer-core@24.43.1";
const HELP = `lm reader <site> [other names of the site]     answers robots with finished pages, on 127.0.0.1:3120
   lm reader yoursite.com www.yoursite.com
   --port 3120        another port
   --lang ar          the language pages are read in when a site picks it by itself (en)
   --chrome <file>    the browser, if it is not found by itself
   --name <name>      the reader's own address, when sites on other servers use it through reader.php
                      (reader.example.com, sent on to this port by the web server here)
   --nginx --apache   print the server rules that send robots here
   --php <address>    print the reader.php and its .htaccess rule for a site on PHP hosting
   --service          print a systemd service that keeps it running`;

function driver() {
  const at = path.join(HOME, "node_modules", "puppeteer-core");
  for (const p of ["puppeteer-core", at]) try { require.resolve(p); return p; } catch (e) { /* the next place */ }
  console.log("First time: getting " + DRIVER + " ...");
  fs.mkdirSync(HOME, { recursive: true });
  const r = spawnSync("npm", ["install", "--prefix", HOME, "--no-audit", "--no-fund", "--silent", DRIVER], { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) throw new Error("npm could not install " + DRIVER + ".");
  return at;
}

module.exports = function reader(argv) {
  const opt = {}, sites = [];
  for (let i = 0; i < argv.length; i++) {
    const m = /^--(\w+)(?:=(.*))?$/.exec(argv[i]);
    if (!m) sites.push(argv[i]); else opt[m[1]] = /^(port|lang|chrome|name|php)$/.test(m[1]) ? m[2] || argv[++i] : true;
  }
  const at = "http://127.0.0.1:" + (Number(opt.port) || 3120), rules = require("./rules.js");
  if (opt.nginx) return console.log(rules.nginx(at));
  if (opt.apache) return console.log(rules.apache(at));
  if (opt.php) return console.log(rules.apachePhp() + "\n" + rules.php(rules.address(opt.php) || at));
  const bad = sites.find((s) => !/^(https?:\/\/)?[a-z0-9.-]+(:\d+)?\/?$/i.test(s));
  if (!sites.length || opt.help || bad || (opt.name && !/^[a-z0-9.-]+$/i.test(opt.name))) { console.log((bad ? "Not a site name: " + bad + "\n\n" : "") + HELP); process.exitCode = opt.help ? 0 : 1; return; }
  if (opt.service) return console.log(`[Unit]
Description=LumenJS page reader for ${sites.join(", ")}
After=network-online.target
Wants=network-online.target

[Service]
User=${os.userInfo().username === "root" ? "www-data" : os.userInfo().username}
ExecStart=${process.execPath} ${path.resolve(process.argv[1])} reader ${sites.join(" ")} --port ${Number(opt.port) || 3120}${opt.lang ? " --lang " + opt.lang : ""}${opt.name ? " --name " + opt.name : ""}
StateDirectory=lumenjs-reader
Environment=HOME=/var/lib/lumenjs-reader
Restart=always
RestartSec=3
KillMode=mixed
MemoryMax=1800M
TasksMax=2500

[Install]
WantedBy=multi-user.target`);
  const chrome = opt.chrome || process.env.CHROME || require("./chrome.js")();
  if (!chrome) { console.log("No Chrome or Chromium here. On Debian or Ubuntu: sudo apt install chromium. Or give its place with --chrome <file>."); process.exitCode = 1; return; }
  if (process.getuid && process.getuid() === 0) { console.log("Run the reader as a normal user, not as root: the browser keeps its own protection only then."); process.exitCode = 1; return; }
  Object.assign(process.env, { CHROME: chrome, PUPPETEER: driver(), RENDER_SITES: sites.join(" "), PORT: String(Number(opt.port) || 3120), RENDER_CACHE: process.env.RENDER_CACHE || path.join(HOME, "pages"), ...(opt.lang ? { RENDER_LANG: opt.lang } : {}), ...(opt.name ? { READER_NAME: opt.name } : {}) });
  console.log("Reading " + sites.join(", ") + " for robots at " + at + "  (the server rules: lm reader --nginx, or --apache)");
  require("./server.js");
};
