module.exports = {
  id: 'LM-D4',
  severity: 'warning',
  title: 'A very long view',
  kinds: ['view', 'widget'],
  ref: 'reference §14.4',
  fix: 'split it into sub-views (view="section/part"), one section per file, as the Rahimoun ERP does',
  check(file, { report }) {
    if (file.lines > 600) report(0, `${file.lines} lines in one view`);
  },
};
