// 2026-12-12: the element → source map. A view is literal HTML, so the map is built by walking it; these tests pin the
// two things that make it useful (where the element IS, and which element a person means) and the things that must
// never leak into it (script, style and settings content).
const { elementsOf, findInMap } = require('../lib/element-map');

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++;
  console.log('FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
}

const VIEW = `<div class="hero">
    <h1 class="cw" id="title">Welcome</h1>
    <a href="/x" class="btn primary">Read the Docs</a>
    <img src="/a.svg" alt="logo" />
    <script>const a = "<b>not an element</b>";</script>
    <style>.x { color: red }</style>
    <settings>
    { layout: 'default' }
    </settings>
</div>
`;
const els = elementsOf(VIEW, 'src/views/home.view');

const link = els.find((e) => e.tag === 'a');
check('link found', !!link);
check('link classes', link && JSON.stringify(link.classes) === JSON.stringify(['btn', 'primary']), link && link.classes);
check('link text', link && link.text === 'Read the Docs', link && link.text);
check('link line', link && link.line === 3, link && link.line);
check('link column', link && link.column === 5, link && link.column);
check('link file', link && link.file === 'src/views/home.view', link && link.file);
check('link path', link && link.path === 'div:nth-of-type(1)>a:nth-of-type(1)', link && link.path);

check('h1 id', els.find((e) => e.tag === 'h1').id === 'title');
check('no <b> from a script string', !els.some((e) => e.tag === 'b'));
check('no settings element', !els.some((e) => e.tag === 'settings'));
check('no script element', !els.some((e) => e.tag === 'script'));
check('only real elements', JSON.stringify(els.map((e) => e.tag)) === JSON.stringify(['div', 'h1', 'a', 'img']), els.map((e) => e.tag));

const map = { elements: els };
check('by id', findInMap(map, { id: 'title' })[0].tag === 'h1');
check('by class', findInMap(map, { classes: ['primary'] })[0].tag === 'a');
check('by text', findInMap(map, { text: 'Read the Docs' })[0].tag === 'a');
check('nothing matches nothing', findInMap(map, { text: 'nothing like this' }).length === 0);

const list = elementsOf('<ul><li>a</li><li>b</li></ul>', 'src/views/list.view').filter((e) => e.tag === 'li');
check('sibling paths', JSON.stringify(list.map((e) => e.path)) === JSON.stringify(['ul:nth-of-type(1)>li:nth-of-type(1)', 'ul:nth-of-type(1)>li:nth-of-type(2)']), list.map((e) => e.path));
check('sibling text', JSON.stringify(list.map((e) => e.text)) === JSON.stringify(['a', 'b']), list.map((e) => e.text));

// The writer itself, on a real folder: a project in, .lumenjs/element-map.json out (the build calls exactly this).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { writeElementMap } = require('../lib/element-map');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-map-'));
fs.mkdirSync(path.join(dir, 'src', 'views'), { recursive: true });
fs.mkdirSync(path.join(dir, 'node_modules', 'junk'), { recursive: true });
fs.writeFileSync(path.join(dir, 'src', 'views', 'home.view'), '<div class="hero"><a class="btn">Read</a></div>');
fs.writeFileSync(path.join(dir, 'node_modules', 'junk', 'x.html'), '<b>not part of the site</b>');
const written = writeElementMap(dir);
const saved = JSON.parse(fs.readFileSync(written.output, 'utf8'));
check('writer writes .lumenjs/element-map.json', written.output.endsWith(path.join('.lumenjs', 'element-map.json')), written.output);
check('writer records the elements', saved.elements.length === 2, saved.elements.length);
check('writer skips node_modules', saved.files.length === 1, saved.files);
check('writer points at the source file', saved.elements[1].file === 'src/views/home.view', saved.elements[1].file);
// `<div class="hero">` is 18 characters, so `<a` is the 19th (1-based) — the column a text editor shows.
check('writer line and column', saved.elements[1].line === 1 && saved.elements[1].column === 19, [saved.elements[1].line, saved.elements[1].column]);
fs.rmSync(dir, { recursive: true, force: true });

console.log(`element-map: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
