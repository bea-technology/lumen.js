// 2026-12-07: `lm update-core` refused every --serverless project (no config.json in git), printed "doesn't look like
// a LumenJS project", exited 0 and changed nothing, so build scripts that ran it went on bundling the old runtime while
// the page claimed the new release (roxyon-ai-ui and roxyon.ai shipped without the 2.10 fixes). It also skipped a
// runtime of the same SIZE as the new one. Now: src/index.html or src/js/lm.js is enough, bytes are compared, and a
// refusal exits 1.
const fs = require('fs');
const os = require('os');
const path = require('path');
const fcs = require('../lib/fcs.js');

let pass = 0, fail = 0;
function check(name, cond, detail) {
    if (cond) { pass++; console.log('PASS  ' + name); }
    else { fail++; console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
const seed = fs.readFileSync(path.join(__dirname, '..', 'lib', 'files', 'libs', 'lm.js'));
const cwd = process.cwd();
const quiet = (fn) => { const log = console.log; console.log = () => {}; try { fn(); } finally { console.log = log; } };

// a serverless project: src/index.html + an old runtime, no config.json
const a = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-uc-'));
fs.mkdirSync(path.join(a, 'src', 'js'), { recursive: true });
fs.writeFileSync(path.join(a, 'src', 'index.html'), '<div app></div>');
fs.writeFileSync(path.join(a, 'src', 'js', 'lm.js'), 'old runtime');
process.chdir(a); process.exitCode = 0; quiet(() => fcs.updateCore());
check('a project without config.json gets the runtime', fs.readFileSync(path.join(a, 'src', 'js', 'lm.js')).equals(seed));
check('and the command succeeds', !process.exitCode);

// same size, different bytes: still replaced
const same = Buffer.alloc(seed.length, 0x20);
fs.writeFileSync(path.join(a, 'src', 'js', 'lm.js'), same);
quiet(() => fcs.updateCore());
check('a runtime of the same size but other bytes is replaced', fs.readFileSync(path.join(a, 'src', 'js', 'lm.js')).equals(seed));

// not a project: refuses AND fails
const b = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-uc-none-'));
process.chdir(b); process.exitCode = 0; quiet(() => fcs.updateCore());
check('a folder that is not a project fails the command (exit 1)', process.exitCode === 1);
check('and nothing is written there', !fs.existsSync(path.join(b, 'src')));
process.chdir(cwd); process.exitCode = 0;

console.log(`\n${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
