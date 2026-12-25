// Reading the address yourself: a view or widget that reads location keeps a stale copy; `nodes` is current at every render.
module.exports = {
  id: 'LM-R3',
  severity: 'error',
  title: 'Reading location.pathname / search in a view or widget',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §14.2',
  fix: 'read nodes[n] for path segments and View.params for ?query values',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/\blocation\s*\.\s*(pathname|search)\b(?!\s*=)/, 'code')) {
      const line = file.text.slice(file.text.lastIndexOf('\n', offset) + 1, file.text.indexOf('\n', offset));
      if (/pushURL\s*\(\s*location\.pathname/.test(line)) continue; // the documented sign-in return (§14.7)
      report(offset, `\`location.${m[1]}\` read in a ${file.kind}`);
    }
  },
};
