// A menu item whose only job is to navigate, written as a click handler: no address on hover, no new tab, no active class.
module.exports = {
  id: 'LM-R4',
  severity: 'error',
  title: 'A click handler that only navigates',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §14.3',
  fix: 'make it a link: <a href="/admin/players" n1="players">…</a>',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/@(?:click|tap)\s*=\s*"\s*pushURL\s*\(\s*['`][^'`]*['`]\s*\)\s*;?\s*"/, 'template')) {
      report(offset, `\`${m[0].slice(0, 60)}\` is a link written as a click handler`);
    }
  },
};
