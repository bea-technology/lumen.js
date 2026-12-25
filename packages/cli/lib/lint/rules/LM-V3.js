module.exports = {
  id: 'LM-V3',
  severity: 'error',
  title: 'tpl= on an element without :for',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §14.10',
  fix: 'put tpl="name" on the :for element itself',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/<[a-zA-Z][\w-]*\b[^>]*\stpl\s*=\s*"[^"]*"[^>]*>/, 'template')) {
      if (!/\s:for\s*=/.test(m[0])) report(offset, 'tpl= only works on a :for element');
    }
  },
};
