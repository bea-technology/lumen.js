module.exports = {
  id: 'LM-V1',
  severity: 'error',
  title: 'bind= in a V2 project',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §5.1',
  fix: 'delete bind=: every top-level var/let/const in a view is reactive in V2',
  check(file, { matches, report }) {
    for (const { offset } of matches(/\sbind\s*=\s*"/, 'template')) report(offset, 'bind= is V1 syntax');
  },
};
