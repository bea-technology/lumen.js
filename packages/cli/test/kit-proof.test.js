// The Roxyon kit proof project (D-20261216-08, item 8): a fresh project with rx.js 2.0.4 sign-in
// (login.view), a 200-row lmlst list (home.view) and a modal (src/views/modals/row_detail.view),
// linted with every rule on — it must come out clean.
const fs = require('fs');
const path = require('path');
const { lint } = require('../lib/lint');

let pass = 0, fail = 0;
function check(name, cond, detail) {
    if (cond) { pass++; return; }
    fail++;
    console.log('FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
}

const ROOT = path.join(__dirname, '..', '..', '..', 'examples', 'kit-proof');
const r = lint(ROOT, { all: true });
check('kit proof project: 0 errors under every rule (lm lint --all)', r.errors === 0, r.findings);
const login = fs.readFileSync(path.join(ROOT, 'src/views/login.view'), 'utf8');
const home = fs.readFileSync(path.join(ROOT, 'src/views/home.view'), 'utf8');
check('kit proof: the sign-in view signs in with rx.login', /rx\.login\(/.test(login));
check('kit proof: the sign-in view never stores a token itself', !/sessionStorage|localStorage/.test(login));
check('kit proof: the 200-row list is an lmlst fed by rx.get', /<lmlst/.test(home) && /rx\.get\(/.test(home));
check('kit proof: the modal view exists under src/views/modals', fs.existsSync(path.join(ROOT, 'src/views/modals/row_detail.view')));

console.log(`kit-proof: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
