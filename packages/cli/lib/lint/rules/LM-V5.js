// @init merges a PLAIN object synchronously; a Promise is not awaited, so the sub-view renders empty.
module.exports = {
  id: 'LM-V5',
  severity: 'error',
  title: '@init handler that is async or returns a Promise',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §14.4',
  fix: 'return a plain object from @init (e.g. { id: nodes[1] }) and load data inside the sub-view',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/@init\s*=\s*"\s*([A-Za-z_$][\w$]*)/, 'template')) {
      const name = m[1];
      for (const s of file.scripts) {
        const fn = new RegExp(`(async\\s+function\\s+${name}\\b|function\\s+${name}\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\breturn\\s+(fetch|engine\\.|new\\s+Promise|[^;\\n]*\\.then\\s*\\())`).exec(s.code);
        if (fn) report(offset, `@init="${name}" ${/^async/.test(fn[0]) ? 'is async' : 'returns a Promise'}`);
      }
    }
  },
};
