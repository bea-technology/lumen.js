// Academy 2026-12-14: view="admin/{{ admRoute }}" with admRoute computed once from location.pathname — the section never
// changed after a link. The URL is the state (reference §14.2).
module.exports = {
  id: 'LM-R1',
  severity: 'error',
  title: 'A section view picked from a variable instead of the URL',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §14.2',
  fix: 'mount the section from the URL: view="admin/{{ nodes[1] }}"; links and pushURL then switch it',
  check(file, { matches, report }) {
    const readsLocation = file.scripts.some((s) => /\blocation\s*\.\s*(pathname|href|hash)\b/.test(s.code));
    for (const { m, offset } of matches(/\bview\s*=\s*"([^"]*\{\{([^}]*)\}\}[^"]*)"/, 'template')) {
      const expr = m[2].trim();
      if (/^nodes\s*\[/.test(expr) || /^globals\b/.test(expr)) continue;
      const name = (/^[A-Za-z_$][\w$]*/.exec(expr) || [])[0];
      if (!name) continue;
      const declared = file.scripts.some((s) => new RegExp(`(^|\\n)\\s*(var|let|const)\\s+${name}\\b`).test(s.code));
      if (declared && readsLocation) report(offset, `view="${m[1]}" picks the section from \`${name}\`, which is set from location once and never follows a link`);
    }
  },
};
