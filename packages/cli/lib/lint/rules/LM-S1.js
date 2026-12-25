// 2026-12-16 (D-20261216-08): every Roxyon site loads MobiusCSS 1.0.0 (the console's own class kit) and uses its
// classes before writing CSS. Without the link every class is invented by hand.
module.exports = {
  id: 'LM-S1',
  severity: 'error',
  title: 'src/index.html does not load MobiusCSS',
  kinds: ['html'],
  ref: 'reference §14.11',
  fix: 'add <link rel="stylesheet" href="https://cdn.roxyon.com/mobius/1.0.0/mobius.css"> to src/index.html',
  check(file, { report }) {
    if (/mobius(?:\.min)?\.css/i.test(file.text)) return;
    const at = file.text.search(/<link|<script|<style/i);
    report(at < 0 ? 0 : at, 'MobiusCSS 1.0.0 is not loaded — classes are being written by hand');
  },
};
