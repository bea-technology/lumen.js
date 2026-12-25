// 2026-12-16 (D-20261216-08): a `:for` over an answer from the server renders every row at once, with no paging
// and no empty or loading state. Records are listed with the listing system (lmlst). A `:for` with no `:for-limit`
// over a local list is only a warning: fine while it stays short, a hand-made long list the day it grows.
module.exports = {
  id: 'LM-L1',
  severity: 'error',
  title: 'A :for over a server answer instead of lmlst',
  kinds: ['view', 'widget'],
  ref: 'reference §14.11',
  fix: 'list records with <lmlst @query="queryList" :config="myConfig">: set config.total = r.count and list.setData(r.results)',
  check(file, { matches, report }) {
    if (matches(/<lmlst\b/i, 'template').length) return;
    if (matches(/:for-limit\b/, 'template').length) return;
    const loops = matches(/:for\s*=\s*"([A-Za-z_$][\w$]*)\s+as\b/, 'template');
    if (!loops.length) return;
    const code = file.scripts.map((s) => s.code).join('\n');
    const server = /\b(?:rx|API)\s*\.\s*(?:get|post)\s*\(|\bfetch\s*\(/.test(code);
    for (const { m, offset } of loops) {
      const name = m[1];
      const fed = new RegExp(`\\b${name}\\s*=[^\\n]*(?:\\.results\\b|\\.rows\\b|\\.count\\b|await)`).test(code);
      if (fed && server) report(offset, `\`${name}\` is filled from the server and drawn with :for — every row, no paging`);
      else if (!fed) report(offset, `:for over \`${name}\` with no :for-limit — add :for-limit="20", or lmlst if this list can grow`, undefined, 'warning');
    }
  },
};
