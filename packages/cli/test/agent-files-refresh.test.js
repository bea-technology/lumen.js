// 2026-12-14 (D-20261214-04): update-core refreshes the LumenJS block of AGENTS.md and keeps the project's own notes.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { addAgentFiles } = require('../lib/fcs');

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++;
  console.log('FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 300));
}
const tpl = fs.readFileSync(path.join(__dirname, '..', 'lib', 'files', 'project', 'AGENTS.md'), 'utf8');
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'agents-'));

const a = dir();
fs.writeFileSync(path.join(a, 'AGENTS.md'), '# AGENTS.md — LumenJS project\n\nold 40-line guide\n');
addAgentFiles(a);
check('old generated guide is replaced', fs.readFileSync(path.join(a, 'AGENTS.md'), 'utf8') === tpl);

const b = dir();
fs.writeFileSync(path.join(b, 'AGENTS.md'), '<!-- lumenjs:begin -->\nold block\n<!-- lumenjs:end -->\n\n## Our notes\nkeep me\n');
addAgentFiles(b);
const bt = fs.readFileSync(path.join(b, 'AGENTS.md'), 'utf8');
check('block refreshed', bt.startsWith(tpl.trimEnd()) && !bt.includes('old block'), bt.slice(0, 200));
check('project notes kept', bt.includes('## Our notes\nkeep me'), bt.slice(-80));

const c = dir();
fs.writeFileSync(path.join(c, 'AGENTS.md'), '# Our own agent rules\n');
addAgentFiles(c);
check('a hand-written file is never touched', fs.readFileSync(path.join(c, 'AGENTS.md'), 'utf8') === '# Our own agent rules\n');
check('template mentions lm lint', tpl.includes('`lm build` runs `lm lint` first'));

console.log(`agent-files-refresh: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
