// A second app beside LumenJS: a big script in src/js that builds UI (Academy's 501-line admin.js).
module.exports = {
  id: 'LM-D3',
  severity: 'error',
  title: 'A large project script that builds the UI itself',
  kinds: ['js'],
  ref: 'reference §14.1',
  fix: 'move each screen into a .view (one section per file, mounted with view="…"); keep shared helpers small, in src/index.js or globals',
  check(file, { matches, report }) {
    if (file.lines <= 150) return;
    const builds = matches(/\b(createElement|appendChild|innerHTML|insertAdjacentHTML|replaceChildren)\b/, 'code');
    if (builds.length) report(builds[0].offset, `${file.rel} is ${file.lines} lines and builds DOM (${builds.length} places)`);
  },
};
