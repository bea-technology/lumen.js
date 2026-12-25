const HTML = require('../html-tags');
const DIRECTIVES = new Set('if else else-if for for-if for-limit for-offset for-disabled show class attr src hover hover-enter hover-leave lookup-callback bind'.split(' '));
module.exports = {
  id: 'LM-E3',
  severity: 'error',
  title: 'A :directive the runtime does not have',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §5, §6',
  fix: 'use :if / :else / :for / :show / :class / :attr / :src (reference §5-§6)',
  check(file, { matches, report }) {
    for (const { m: tag, offset: at } of matches(/<([a-zA-Z][\w-]*)\b[^>]*>/, 'template')) {
      if (!HTML.has(tag[1].toLowerCase())) continue; // a component's own attributes (lmlst :config) are its business
      const re = /\s:([A-Za-z][\w-]*)\s*=/g;
      let m;
      while ((m = re.exec(tag[0]))) {
        if (DIRECTIVES.has(m[1]) || m[1] === 'data') continue; // :data -> LM-V2
        report(at + m.index, `:${m[1]} is not a LumenJS directive`);
      }
    }
  },
};
