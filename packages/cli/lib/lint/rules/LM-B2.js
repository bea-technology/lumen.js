// 2026-12-16 (D-20261216-08): rx.js is the only Base SDK a Roxyon site uses. A Base call in a project whose
// src/index.html does not load rx.js (or loads an older one) fails at the first call.
// 2026-12-19: new projects load 2.0.5 (2.0.4's token delete broke pages whose rx is a reactive variable);
// the check still accepts 2.0.4 so projects already shipped on it are not flagged.
module.exports = {
  id: 'LM-B2',
  severity: 'error',
  title: 'Roxyon Base used without rx.js 2.0.5 loaded',
  kinds: ['view', 'widget', 'layout', 'js', 'index'],
  ref: 'reference §14.11',
  fix: 'load rx.js 2.0.5 in src/index.html: <script src="https://cdn.roxyon.com/libs/rxjs/2.0.5/rx.js"></script>',
  check(file, { project, matches, report }) {
    const uses = matches(/\brx\s*\.\s*(?:get|post|put|patch|delete|login|logout|me|contact|isLoggedIn)\b|\bnew\s+RX\s*\(/, 'text');
    if (!uses.length) return;
    const html = (project && project.indexHtml) || '';
    const m = html.match(/libs\/rxjs\/(\d+)\.(\d+)\.(\d+)\/rx(?:\.min)?\.js/);
    const ok = m && (Number(m[1]) > 2 || (Number(m[1]) === 2 && (Number(m[2]) > 0 || Number(m[3]) >= 4)));
    if (ok) return;
    report(uses[0].offset, m ? `rx.js ${m[1]}.${m[2]}.${m[3]} is too old — 2.0.4 or newer is required` : 'Roxyon Base is called but rx.js is not loaded in src/index.html');
  },
};
