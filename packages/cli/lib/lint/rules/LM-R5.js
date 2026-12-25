// Menus mark the current item with nK (the runtime adds `.active`); hand-written active classes go stale.
module.exports = {
  id: 'LM-R5',
  severity: 'warning',
  title: 'Menu links without nK active marking',
  kinds: ['widget', 'layout'],
  ref: 'reference §14.8',
  fix: 'add nK="value" (n0…n9) to each menu link, e.g. <a href="/admin/players" n1="players">, and style .active',
  check(file, { matches, report }) {
    const links = matches(/<a\b[^>]*\bhref\s*=\s*"\/[^"]*"[^>]*>/, 'template');
    const unmarked = links.filter(({ m }) => !/\bn\d\s*=/.test(m[0]));
    if (links.length >= 3 && unmarked.length === links.length) report(unmarked[0].offset, `${links.length} in-app links and none marks the current page`);
  },
};
