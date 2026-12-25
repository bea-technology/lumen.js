module.exports = {
  id: 'LM-V4',
  severity: 'error',
  title: 'Own scroll-to-top after navigation',
  kinds: ['view', 'widget', 'layout', 'js', 'index'],
  ref: 'reference §14.3',
  fix: 'remove it: since 2.6.4 every page change scrolls to the top by itself',
  check(file, { matches, report }) {
    for (const { offset } of matches(/pushURL\s*\([^)]*\)\s*;?[^\n]*\n?[^\n]*\b(st\s*\(\s*0\s*\)|scrollTo\s*\(\s*0)/, 'code')) report(offset, 'scroll-to-top right after pushURL');
  },
};
