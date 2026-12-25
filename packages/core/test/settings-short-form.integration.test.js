// <settings> in both forms (2.14.1): the object literal, and the guide's short form without braces, which used to fail
// quietly so the page got the default layout and no auth gate.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/_re.js'), 'utf8');
const body = src.slice(src.indexOf('function parseViewSettings'), src.indexOf('\nclass _v'));
const parse = new Function(body + '; return parseViewSettings;')();
const cases = [
    ['{ layout: "app", requireAuth: false }', { layout: 'app', requireAuth: false }],
    ["\n{\n layout: 'app',\n};\n", { layout: 'app' }],
    ['\n    layout: app,\n    requireAuth: true\n', { layout: 'app', requireAuth: true }],
    ['layout: app', { layout: 'app' }],
    ['layout: "my-app"; hasNav: false', { layout: 'my-app', hasNav: false }],
    ['', {}],
];
let fail = 0;
for (const [text, want] of cases) {
    const got = JSON.stringify(parse(text));
    const ok = got === JSON.stringify(want);
    if (!ok) fail++;
    console.log((ok ? 'PASS  ' : 'FAIL  ') + JSON.stringify(text) + (ok ? '' : ' -> ' + got));
}
process.exit(fail ? 1 : 0);
