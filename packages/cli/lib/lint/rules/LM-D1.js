// Screens drawn as HTML strings: invisible to reactivity, events and the element map, and an injection risk.
module.exports = {
  id: 'LM-D1',
  severity: 'error',
  title: 'HTML built as a string (innerHTML / outerHTML / insertAdjacentHTML)',
  kinds: ['view', 'widget', 'layout', 'js', 'index'],
  ref: 'reference §5, §6',
  fix: 'write it in the template: {{ }} for values, :for for lists, :if for states, tpl= for row templates',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/\.\s*(innerHTML|outerHTML)\s*\+?=(?!=)|\.\s*insertAdjacentHTML\s*\(|\.\s*html\s*\(\s*[^)\s]/, 'code')) {
      report(offset, `\`${m[0].trim()}\` builds the screen by hand`);
    }
  },
};
