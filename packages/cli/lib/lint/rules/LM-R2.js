// In-app navigation by script: the runtime never sees it, so it reloads the page or does nothing.
module.exports = {
  id: 'LM-R2',
  severity: 'error',
  title: 'Navigation by location / history instead of a link or pushURL',
  kinds: ['view', 'widget', 'layout', 'js', 'index'],
  ref: 'reference §14.3',
  fix: 'use <a href="/path"> or pushURL("/path"); external sites: <a href="https://…" target="_blank">',
  check(file, { matches, report }) {
    const patterns = [
      /\b(?:window\.|document\.)?location(?:\.href)?\s*=(?!=)\s*([^;\n]*)/,
      /\blocation\s*\.\s*(?:assign|replace)\s*\(\s*([^)\n]*)/,
      /\bhistory\s*\.\s*(?:push|replace)State\s*\(/,
    ];
    for (const re of patterns) {
      for (const { m, offset } of matches(re, 'code')) {
        const target = (m[1] || '').trim();
        if (/^['"`](https?:|mailto:|tel:|\/\/)/.test(target)) continue; // leaving the app is fine
        report(offset, `\`${m[0].trim().slice(0, 60)}\` navigates around the LumenJS router`);
      }
    }
  },
};
