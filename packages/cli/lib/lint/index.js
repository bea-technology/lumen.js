// `lm lint` (2026-12-14, D-20261214-04): checks a LumenJS V2 project for code that works on first load and breaks
// later, or that rebuilds by hand what the framework already does. Every finding names the file and line and says the
// right LumenJS way in one line. `lm build` runs it first; errors stop the build.
//
// Rules are data: one file per rule in ./rules (see rules/README.md), each with a bad and a good fixture in
// test/lint-fixtures/<ID>/. Adding a rule needs nothing else: the loader and the fixture test pick it up.
const fs = require('fs');
const path = require('path');
const { loadProject, lineCol } = require('./source');

function loadRules() {
  const dir = path.join(__dirname, 'rules');
  return fs
    .readdirSync(dir)
    .filter((f) => /^LM-[A-Z]\d+\.js$/.test(f))
    .sort()
    .map((f) => require(path.join(dir, f)));
}

/** Matches of `re` in one part of a file ('code' = scripts without comments/strings, 'template', 'text' = raw). */
function matches(file, re, where) {
  const out = [];
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  const parts =
    where === 'template' ? [{ offset: 0, text: file.template || '' }] : where === 'text' ? [{ offset: 0, text: file.text }] : file.scripts.map((s) => ({ offset: s.offset, text: s.code }));
  for (const p of parts) {
    let m;
    g.lastIndex = 0;
    while ((m = g.exec(p.text))) {
      out.push({ m, offset: p.offset + m.index });
      if (m[0] === '') g.lastIndex++;
    }
  }
  return out;
}

function lint(root, opts = {}) {
  const project = loadProject(root);
  try {
    // config.json: { "lumen": { "lint": { "off": { "LM-D4": "reason" } } } } turns a WARNING off with a reason.
    project.config = (JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8')).lumen || {}).lint || {};
  } catch (e) {
    project.config = {};
  }
  const rules = loadRules().filter((r) => !opts.only || opts.only.includes(r.id));
  const off = (project.config && project.config.off) || {};
  const findings = [];
  for (const rule of rules) {
    if (project.v1 && !rule.v1) continue;
    if (rule.severity === 'warning' && off[rule.id]) continue;
    for (const file of project.files) {
      if (rule.kinds && !rule.kinds.includes(file.kind)) continue;
      // report(at, message, fix, severity?): a rule may report one finding softer than its own severity
      // (LM-L1: a :for over a local list is a warning, over a server answer an error, D-20261216-08).
      const report = (at, message, fix, severity) => {
        const { line, col } = lineCol(file.text, at);
        findings.push({ rule: rule.id, severity: severity || rule.severity, file: file.rel, line, col, message, fix: fix || rule.fix, ref: rule.ref });
      };
      try {
        rule.check(file, { project, matches: (re, where) => matches(file, re, where), report });
      } catch (e) {
        findings.push({ rule: rule.id, severity: 'warning', file: file.rel, line: 1, col: 1, message: `rule crashed: ${e.message}`, fix: '', ref: '' });
      }
    }
  }
  // Known findings (2026-12-14): an existing project's first gated build records what is already there in
  // .lumenjs/lint-baseline.json, so no live site stops building the day the linter ships. Those stay visible as
  // "known" warnings; anything NEW is an error. `lm lint --all` ignores the baseline.
  if (!opts.all) {
    const base = readBaseline(root);
    if (base) {
      const left = Object.assign({}, base);
      for (const f of findings) {
        const k = keyOf(f);
        if (f.severity === 'error' && left[k] > 0) {
          left[k]--;
          f.severity = 'warning';
          f.known = true;
        }
      }
    }
  }
  findings.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1) || a.file.localeCompare(b.file) || a.line - b.line);
  const errors = findings.filter((f) => f.severity === 'error').length;
  return { findings, errors, warnings: findings.length - errors, rules: rules.length, files: project.files.length };
}

const BASELINE = path.join('.lumenjs', 'lint-baseline.json');
function keyOf(f) {
  return `${f.rule}|${f.file}|${f.message}`;
}
function readBaseline(root) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, BASELINE), 'utf8')).known || null;
  } catch (e) {
    return null;
  }
}
/** The rules that came with 2.13.0. A baseline written before 2.14.3 has no `rules` list and may be older than these. */
const RULES_2_13 = ['LM-B1', 'LM-B2', 'LM-L1', 'LM-M1', 'LM-S1'];
/**
 * Record today's errors as known: every rule on a project's first gated build, and after that only the rules this
 * project was never checked with. A new linter rule used to stop an existing site from building at all (2026-12-16,
 * beta01.tharchitects.net and LM-S1). Returns how many were recorded on the first run, or null.
 */
function writeBaselineOnce(root) {
  const file = path.join(root, BASELINE);
  const ids = loadRules().map((r) => r.id);
  let base = null;
  try {
    base = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {}
  const first = !base || !base.known;
  if (first) base = { note: 'Errors that were already in this project when lm lint arrived. Fix them when you touch the file; delete an entry once it is gone.', at: new Date().toISOString(), known: {} };
  const seen = first ? [] : Array.isArray(base.rules) ? base.rules : ids.filter((id) => !RULES_2_13.includes(id));
  const fresh = ids.filter((id) => !seen.includes(id));
  if (!fresh.length) return null;
  const r = lint(root, { all: true, only: fresh });
  // An older baseline may already hold some of them: count each once.
  for (const k of Object.keys(base.known)) if (fresh.includes(k.split('|')[0])) delete base.known[k];
  for (const f of r.findings) if (f.severity === 'error') base.known[keyOf(f)] = (base.known[keyOf(f)] || 0) + 1;
  base.rules = ids;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(base, null, 1));
  return first ? r.errors : null;
}

function format(result) {
  const lines = result.findings.map(
    (f) => `${f.severity === 'error' ? '\x1b[31merror\x1b[0m  ' : f.known ? '\x1b[33mknown\x1b[0m  ' : '\x1b[33mwarning\x1b[0m'} ${f.rule}  ${f.file}:${f.line}:${f.col}  ${f.message}\n         → ${f.fix}${f.ref ? ` (${f.ref})` : ''}`,
  );
  const known = result.findings.filter((f) => f.known).length;
  lines.push(`\nlm lint: ${result.errors} error(s), ${result.warnings - known} warning(s)${known ? `, ${known} known (recorded before the linter; fix when you touch the file)` : ''} in ${result.files} file(s), ${result.rules} rules.`);
  return lines.join('\n');
}

/** The `lm lint [--json] [--only=LM-R1,LM-D1]` command. Exit code 1 when there is an error. */
function command(argv) {
  const json = argv.includes('--json');
  const onlyArg = argv.find((a) => a.startsWith('--only='));
  const result = lint(process.cwd(), { only: onlyArg ? onlyArg.slice(7).split(',') : null, all: argv.includes('--all') });
  // exitCode, not exit(): a large --json report must reach a pipe in full.
  process.stdout.write((json ? JSON.stringify(result, null, 1) : format(result)) + '\n');
  process.exitCode = result.errors ? 1 : 0;
}

module.exports = { lint, format, command, loadRules, writeBaselineOnce };
