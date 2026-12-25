"use strict";
// app-version.json — the tiny file `lm build` puts at the site root (2026-12-18).
//
// Before: an open page checked for a new build by downloading all of index.html every 5 minutes and reading the
// app.<stamp> out of it. Now it fetches this file instead: two fields, about 60 bytes, no HTML:
//
//     {"build":1797591234567,"version":"2026.12.18.1200"}
//
// `build` is the same ms-epoch stamp the bundle is named with (/js/app.<build>.js), `version` is that stamp in the
// LM_VERSION shape ("YYYY.MM.DD.HHMM" UTC). The build writes it next to index.html on EVERY build, so any deploy that
// changes the site changes this file, and every open page shows the "A new version is available — Reload" bar.
//
// The runtime side is packages/core/src/update-check.js (it reads this file and falls back to index.html when the
// file is missing, so sites built before this keep working).
//
// Note for deploy scripts that ship files WITHOUT rebuilding: bump app-version.json yourself (write the new build
// ms + version) or open pages will not see the change.

/** "YYYY.MM.DD.HHMM" (UTC) for a ms-epoch stamp — the same shape as LM_VERSION in the runtime. */
function versionOf(build) {
  const d = new Date(Number(build) || 0);
  const p = (n) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear() +
    "." +
    p(d.getUTCMonth() + 1) +
    "." +
    p(d.getUTCDate()) +
    "." +
    p(d.getUTCHours()) +
    p(d.getUTCMinutes())
  );
}

/** The file's exact bytes: one line, no spaces, trailing newline. */
function appVersionJson(build) {
  return JSON.stringify({ build: Number(build), version: versionOf(build) }) + "\n";
}

/** Write app-version.json into the build output folder. Returns { build, version, bytes }. */
function writeAppVersion(dest, build) {
  const fs = require("fs");
  const path = require("path");
  const body = appVersionJson(build);
  fs.writeFileSync(path.join(dest, "app-version.json"), body);
  return { build: Number(build), version: versionOf(build), bytes: Buffer.byteLength(body) };
}

module.exports = { versionOf, appVersionJson, writeAppVersion };
