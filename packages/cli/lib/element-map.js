"use strict";
// Element-to-source map (2026-12-12). A LumenJS view or layout is literal HTML, so every element a visitor sees can be
// pointed at the file, line and column that renders it — without a browser, without DOM instrumentation and without
// touching the runtime. `lm build` writes `.lumenjs/element-map.json` in the project; an agent (or a person) can then
// answer "which line draws this button?" with one lookup instead of grepping a flat tree and backtracking.
//
//   node -e "console.log(require('./lib/element-map').writeElementMap(process.cwd()))"
//
// Nothing here may ever break a build: the caller wraps it in try/catch and it only ever writes one file.

const fs = require("fs");
const path = require("path");

const VOID = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr",
]);
// Their content is code or settings, never an element a visitor sees.
const OPAQUE = new Set(["script", "style", "settings", "template"]);
const MAX_ELEMENTS = 8000;

function listSourceFiles(root) {
  const out = [];
  const seen = new Set();
  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === "node_modules" || e.name === "dist" || e.name === ".git" || e.name === ".lumenjs") continue;
        walk(full);
        continue;
      }
      const ext = path.extname(e.name).toLowerCase();
      if (ext !== ".view" && ext !== ".layout" && ext !== ".html") continue;
      if (seen.has(full)) continue;
      seen.add(full);
      out.push(full);
    }
  };
  walk(path.join(root, "src"));
  return out;
}

/** Line and column (1-based) of a character index. */
function placeOf(text, index) {
  let line = 1;
  let lastBreak = -1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lastBreak = i;
    }
  }
  return { line, column: index - lastBreak };
}

function attr(raw, name) {
  const m = raw.match(new RegExp("\\b" + name + "\\s*=\\s*([\"'])([\\s\\S]*?)\\1", "i"));
  return m ? m[2] : "";
}

function squash(s, max) {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max) : t;
}

/** Every element in one markup file, with where it is written. */
function elementsOf(text, file) {
  const out = [];
  const stack = [];
  const counters = new Map();
  const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  let m;
  let opaqueDepth = 0;
  while ((m = TAG.exec(text)) !== null) {
    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();
    const raw = m[3] || "";
    const selfClosed = m[4] === "/" || VOID.has(tag);
    if (closing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      if (OPAQUE.has(tag) && opaqueDepth > 0) opaqueDepth--;
      continue;
    }
    if (opaqueDepth > 0) {
      if (OPAQUE.has(tag) && !selfClosed) opaqueDepth++;
      continue;
    }
    const parentKey = stack.map((s) => s.tag + ":" + s.n).join(">");
    const key = parentKey + ">" + tag;
    const n = (counters.get(key) || 0) + 1;
    counters.set(key, n);
    if (!selfClosed) stack.push({ tag, n });
    if (OPAQUE.has(tag)) {
      if (!selfClosed) opaqueDepth = 1;
      continue;
    }
    const { line, column } = placeOf(text, m.index);
    // The element's own text: what a visitor reads on it, which is how a person describes it ("the Send button").
    let own = "";
    if (!selfClosed) {
      const rest = text.slice(TAG.lastIndex);
      const next = rest.indexOf("<");
      own = next === -1 ? rest : rest.slice(0, next);
    }
    out.push({
      tag,
      id: attr(raw, "id"),
      classes: attr(raw, "class").split(/\s+/).filter(Boolean),
      text: squash(own, 80),
      path: stack.map((s) => s.tag + ":nth-of-type(" + s.n + ")").join(">"),
      file,
      line,
      column,
    });
  }
  return out;
}

/** Write `.lumenjs/element-map.json` for a project. Returns { output, files, elements }. */
function writeElementMap(projectPath, options) {
  const root = projectPath || process.cwd();
  const files = listSourceFiles(root);
  const elements = [];
  const included = [];
  for (const full of files) {
    const rel = path.relative(root, full).split(path.sep).join("/");
    let text;
    try {
      text = fs.readFileSync(full, "utf8");
    } catch (_) {
      continue;
    }
    const found = elementsOf(text, rel);
    if (!found.length) continue;
    included.push({ file: rel, elements: found.length });
    for (const el of found) {
      if (elements.length >= MAX_ELEMENTS) break;
      elements.push(el);
    }
  }
  const dir = path.join(root, ".lumenjs");
  const output = path.join(dir, "element-map.json");
  if (!(options && options.dryRun)) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      output,
      JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), files: included, elements }, null, 0)
    );
  }
  return { output, files: included.length, elements: elements.length };
}

/**
 * Best matches for a described element: an exact id, then a shared class, then the text a visitor reads. Ties are
 * broken by more matching classes, so "the orange Send button" lands on the button rather than its wrapper.
 */
function findInMap(map, query) {
  const q = {
    id: (query && query.id) || "",
    classes: ((query && query.classes) || []).filter(Boolean),
    text: squash((query && query.text) || "", 80),
    tag: (query && query.tag ? String(query.tag) : "").toLowerCase(),
  };
  const scored = [];
  for (const el of (map && map.elements) || []) {
    let score = 0;
    if (q.id && el.id && el.id === q.id) score += 100;
    for (const c of q.classes) if (el.classes.indexOf(c) !== -1) score += 10;
    if (q.text && el.text) {
      if (el.text === q.text) score += 25;
      else if (el.text.indexOf(q.text) !== -1 || q.text.indexOf(el.text) !== -1) score += 12;
    }
    if (q.tag && el.tag === q.tag) score += 2;
    if (score > 0) scored.push({ score, el });
  }
  scored.sort((a, b) => b.score - a.score || a.el.file.localeCompare(b.el.file) || a.el.line - b.el.line);
  return scored.slice(0, 5).map((s) => Object.assign({ score: s.score }, s.el));
}

module.exports = { writeElementMap, findInMap, elementsOf };
