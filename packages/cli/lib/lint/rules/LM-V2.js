module.exports = {
  id: 'LM-V2',
  severity: 'error',
  title: 'Syntax removed in V2 (comp=, :data=, data-into, session)',
  kinds: ['view', 'widget', 'layout', 'js', 'index'],
  ref: 'reference §14.10',
  fix: 'comp= → tpl= on a :for or view=; :data= → @init; data-into → remove; session → sessionStorage',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/\s(comp|:data|data-into)\s*=\s*"/, 'template')) report(offset, `${m[1]}= no longer exists`);
    for (const { offset } of matches(/(^|[^\w.$])session\s*\.\s*(get|set|remove)\w*\s*\(/, 'code')) report(offset, 'there is no `session` global');
  },
};
