// The file model `lm lint` rules read (2026-12-14, D-20261214-04). A view is literal HTML with <script>, <style> and
// <settings> blocks; rules see the template and the scripts separately, with every line number kept, so a finding
// points at the real line of the real file.
const fs = require('fs');
const path = require('path');

/** Replace a range with spaces but keep every newline, so offsets and line numbers stay true. */
function blank(s) {
  return s.replace(/[^\n]/g, ' ');
}

/** JS with comments and string contents blanked (quotes kept), lines kept: rules match code, not prose. */
function codeOnly(js) {
  let out = '';
  let i = 0;
  const n = js.length;
  while (i < n) {
    const c = js[i];
    const d = js[i + 1];
    if (c === '/' && d === '/') {
      const e = js.indexOf('\n', i);
      const end = e < 0 ? n : e;
      out += blank(js.slice(i, end));
      i = end;
    } else if (c === '/' && d === '*') {
      const e = js.indexOf('*/', i + 2);
      const end = e < 0 ? n : e + 2;
      out += blank(js.slice(i, end));
      i = end;
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && js[j] !== c) {
        if (js[j] === '\\') j++;
        else if (c !== '`' && js[j] === '\n') break;
        j++;
      }
      out += c + js.slice(i + 1, j).replace(/[^\n]/g, (ch) => (/[\w./:-]/.test(ch) ? ch : ' ')) + (js[j] === c ? c : '');
      i = j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** Split a .view/.layout into template text (scripts/styles/settings/comments blanked) and its scripts. */
function splitView(text) {
  let template = text;
  const scripts = [];
  template = template.replace(/<!--[\s\S]*?-->/g, blank);
  template = template.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (m, body, offset) => {
    const start = offset + m.indexOf(body);
    scripts.push({ offset: start, text: body, code: codeOnly(body) });
    return blank(m);
  });
  template = template.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, blank);
  template = template.replace(/<settings\b[^>]*>[\s\S]*?<\/settings>/gi, blank);
  return { template, scripts };
}

function lineCol(text, offset) {
  let line = 1;
  let last = -1;
  for (let i = 0; i < offset && i < text.length; i++) if (text[i] === '\n') { line++; last = i; }
  return { line, col: offset - last };
}

function walk(dir, out) {
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return out;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

/** Every file a rule may look at, with its kind. `lm.js` (the runtime) and plugins are never linted. */
function loadProject(root) {
  const src = path.join(root, 'src');
  const files = [];
  const indexHtml = (() => {
    try {
      return fs.readFileSync(path.join(src, 'index.html'), 'utf8');
    } catch (e) {
      return '';
    }
  })();
  const v1 = /\bbea(\.min)?\.js\b/.test(indexHtml) && !fs.existsSync(path.join(src, 'js', 'lm.js'));
  for (const abs of walk(src, [])) {
    const rel = path.relative(root, abs).split(path.sep).join('/');
    let kind = null;
    if (/\.view$/.test(rel)) kind = /^src\/views\/widgets\//.test(rel) ? 'widget' : 'view';
    else if (/\.layout$/.test(rel)) kind = 'layout';
    else if (/^src\/index\.js$/.test(rel)) kind = 'index';
    else if (/^src\/js\/.+\.js$/.test(rel) && !/\/(lm|bea)(\.min)?\.js$/.test(rel) && !/\/(plugins|libs|vendor)\//.test(rel)) kind = 'js';
    if (!kind) continue;
    const text = fs.readFileSync(abs, 'utf8');
    const file = { abs, rel, kind, text, lines: text.split('\n').length };
    if (kind === 'view' || kind === 'widget' || kind === 'layout') Object.assign(file, splitView(text));
    else Object.assign(file, { template: '', scripts: [{ offset: 0, text, code: codeOnly(text) }] });
    files.push(file);
  }
  if (indexHtml) {
    files.push({ abs: path.join(src, 'index.html'), rel: 'src/index.html', kind: 'html', text: indexHtml, lines: indexHtml.split('\n').length, template: '', scripts: [] });
  }
  return { root, files, indexHtml, v1 };
}

module.exports = { loadProject, splitView, codeOnly, lineCol };
