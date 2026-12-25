// A query that is not plain key=value pairs must never stop the page from rendering (2026-12-23, `?igsh=MzRl==`).
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../vendor/reconnecting-websocket.js'), 'utf8');
const from = src.indexOf('function paraToObj(para) {');
const paraToObj = new Function(src.slice(from, src.indexOf('function getBind(b, d) {')) + '; return paraToObj;')();
const cases = [
    ['', {}], [[], {}], [undefined, {}],
    ['a=1&b=two', { a: '1', b: 'two' }],
    ['q=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7', { q: 'مرحبا' }],
    ['igsh=MzRlODBiNWFlZA==&utm_source=ig', { igsh: 'MzRlODBiNWFlZA==', utm_source: 'ig' }],
    ['ref', { ref: '' }], ['a=1&', { a: '1' }], ['a=%&b=2', { a: '%', b: '2' }],
    ['t=say "hi"', { t: 'say "hi"' }], ['p=c:\\new', { p: 'c:\\new' }],
];
let fail = 0;
for (const [input, want] of cases) {
    let got;
    try { got = JSON.stringify(paraToObj(input)); } catch (e) { got = 'threw ' + e.message; }
    const ok = got === JSON.stringify(want);
    if (!ok) fail++;
    console.log((ok ? 'PASS  ' : 'FAIL  ') + 'query ' + JSON.stringify(input) + (ok ? '' : ' gave ' + got));
}
process.exit(fail ? 1 : 0);
