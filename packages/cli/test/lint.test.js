// `lm lint` (2026-12-14, D-20261214-04). Every rule in lib/lint/rules must have test/lint-fixtures/<ID>/bad.* (at least
// one finding of that rule) and good.* (none of that rule). Adding a rule = rule file + two fixtures; this test finds
// them by itself. Plus the Academy case the linter was written for.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { lint, loadRules } = require('../lib/lint');

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++;
  console.log('FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
}

const WHERE = { view: 'src/views/t.view', widget: 'src/views/widgets/t.view', layout: 'src/layouts/t.layout', js: 'src/js/t.js', html: 'src/index.html' };
const DEFAULT_INDEX = '<link rel="stylesheet" href="https://cdn.roxyon.com/mobius/1.0.0/mobius.css">\n<script src="js/lm.js"></script>';
function project(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lmlint-'));
  fs.mkdirSync(path.join(root, 'src', 'js'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'index.html'), files['src/index.html'] || DEFAULT_INDEX);
  fs.writeFileSync(path.join(root, 'src', 'js', 'lm.js'), '// runtime');
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

const FIX = path.join(__dirname, 'lint-fixtures');
for (const rule of loadRules()) {
  const dir = path.join(FIX, rule.id);
  const names = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  const bad = names.find((n) => n.startsWith('bad.'));
  const good = names.find((n) => n.startsWith('good.'));
  check(`${rule.id} has fixtures`, bad && good, names);
  if (!bad || !good) continue;
  for (const [name, want] of [[bad, true], [good, false]]) {
    const ext = name.split('.').pop();
    const files = { [WHERE[ext]]: fs.readFileSync(path.join(dir, name), 'utf8') };
    // a rule about src/index.html may bring its own page: bad.view + bad-index.html
    const page = path.join(dir, name.replace(/\..*$/, '-index.html'));
    if (fs.existsSync(page)) files['src/index.html'] = fs.readFileSync(page, 'utf8');
    const root = project(files);
    const hits = lint(root, { only: [rule.id] }).findings;
    check(`${rule.id} ${name} ${want ? 'is caught' : 'passes'}`, want ? hits.length > 0 : hits.length === 0, hits.map((h) => `${h.line}: ${h.message}`));
  }
  check(`${rule.id} says the right way`, rule.fix && rule.fix.length > 15 && rule.ref, rule.id);
}

// LM-L1, the softer half (D-20261216-08): a :for over a local list with no :for-limit is a warning, not a build stop.
{
  const warnRoot = project({ 'src/views/local.view': fs.readFileSync(path.join(FIX, 'LM-L1', 'warn.view'), 'utf8') });
  const warnHits = lint(warnRoot, { only: ['LM-L1'] }).findings;
  check('LM-L1 a local :for warns and does not error', warnHits.length === 1 && warnHits[0].severity === 'warning', warnHits);
}

// The Academy admin as it was on 2026-12-14 (reduced): the section never followed a link.
const academy = project({
  'src/views/admin.view': `<div :if="admRoute">
    <div view="admin/{{ admRoute }}"></div>
</div>
<script>
    function admRouteFromURL() {
        var parts = String(window.location.pathname || '/').split('/');
        return parts[2] || '';
    }
    var admRoute = admRouteFromURL();
</script>`,
  'src/views/admin/players.view': `<div id="t"></div><script>document.getElementById('t').innerHTML = '<b>x</b>';</script>`,
});
const r = lint(academy);
const ids = r.findings.map((f) => `${f.rule}@${f.file}:${f.line}`);
check('academy: R1 at the view= line', ids.includes('LM-R1@src/views/admin.view:2'), ids);
check('academy: R3 at the location read', ids.includes('LM-R3@src/views/admin.view:6'), ids);
check('academy: D1 in the section', ids.some((i) => i.startsWith('LM-D1@src/views/admin/players.view')), ids);
check('academy: errors stop the build', r.errors >= 3, r.errors);

// Comments and strings never trigger a rule.
const quiet = project({ 'src/views/q.view': `<p>{{ t }}</p>\n<script>\n  // location.href = "/x"; el.innerHTML = 1\n  var t = "use .innerHTML = never";\n</script>` });
check('comments and strings are not code', lint(quiet).findings.length === 0, lint(quiet).findings);

// A warning can be turned off per project; an error cannot.
const offRoot = project({ 'src/views/long.view': Array(620).fill('<p>x</p>').join('\n'), 'config.json': JSON.stringify({ lumen: { lint: { off: { 'LM-D4': 'generated table, reviewed' } } } }) });
check('warning off with a reason', lint(offRoot).findings.every((f) => f.rule !== 'LM-D4'), lint(offRoot).findings);

// Baseline: an existing project's errors become "known"; a NEW error still stops the build.
const { writeBaselineOnce } = require('../lib/lint');
const old = project({ 'src/views/a.view': '<div id="x"></div><script>document.getElementById("x").innerHTML = "<b>1</b>";</script>' });
check('baseline records existing errors', writeBaselineOnce(old) === 1);
check('baseline is written once', writeBaselineOnce(old) === null);
check('known error no longer stops the build', lint(old).errors === 0 && lint(old).findings[0].known === true, lint(old).findings);
check('--all still shows it as an error', lint(old, { all: true }).errors === 1);
fs.writeFileSync(path.join(old, 'src/views/b.view'), '<button @submit="x">x</button>');
check('a new error stops the build', lint(old).errors === 1 && lint(old).findings.find((f) => f.severity === 'error').rule === 'LM-E1', lint(old).findings);

// A rule newer than the baseline (2.14.3): what was there becomes known once; new code is held to it.
const bl = path.join(old, '.lumenjs/lint-baseline.json');
fs.unlinkSync(path.join(old, 'src/views/b.view'));
const older = JSON.parse(fs.readFileSync(bl, 'utf8'));
older.known = {}; older.rules = older.rules.filter((i) => i !== 'LM-D1');
fs.writeFileSync(bl, JSON.stringify(older));
check('without the rule recorded it is an error', lint(old).errors === 1);
writeBaselineOnce(old);
check('a new rule spares what was already there', lint(old).errors === 0, lint(old).findings);
fs.writeFileSync(path.join(old, 'src/views/c.view'), '<div id="y"></div><script>document.getElementById("y").innerHTML = "<b>1</b>";</script>');
writeBaselineOnce(old);
check('and stops new code that breaks it', lint(old).errors === 1);

console.log(`lint: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
