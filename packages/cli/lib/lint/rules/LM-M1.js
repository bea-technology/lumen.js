// 2026-12-16 (D-20261216-08): a dialog is the modal system — modal="id" on the trigger and its own view under
// src/views/modals/. A fixed overlay toggled by a variable is a hand-built modal (backdrop, Esc, scroll and focus
// all missing).
module.exports = {
  id: 'LM-M1',
  severity: 'error',
  title: 'A hand-built modal instead of the modal system',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §14.11',
  fix: 'open a modal view: <button modal="add_domain" modal-class="modal-class">…</button>, the body in src/views/modals/add_domain.view',
  check(file, { matches, report }) {
    const tagRe = /<(?:div|section|aside|article|form|dialog)[^>]*?(?:class\s*=\s*"[^"]*\b(?:modal|overlay|popup|backdrop)\b[^"]*"|id\s*=\s*"(?:modal|overlay|popup)\b[^"]*")[^>]*>/i;
    for (const { m, offset } of matches(tagRe, 'template')) {
      const tag = m[0];
      if (/\smodal\s*=/.test(tag)) continue;
      if (/\s(?::if|:show|t|tcn|tns)\s*=/.test(tag)) {
        report(offset, 'a dialog drawn and toggled by hand — use modal="id" and a view under src/views/modals/');
      }
    }
  },
};
