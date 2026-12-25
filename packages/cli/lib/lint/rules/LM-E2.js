// Listeners added by hand in a view: they are not delegated, stack up on every render and outlive the page.
module.exports = {
  id: 'LM-E2',
  severity: 'error',
  title: 'addEventListener / onX = in a view instead of an @event',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §6.3',
  fix: 'put the event on the element: @click, @scroll-bottom, @keydown, @swipe-left … (delegated, survives re-renders)',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/\.\s*addEventListener\s*\(\s*['"`]([\w-]+)|\.\s*on(click|scroll|keydown|keyup|input|change|submit|mouseover|touchstart)\s*=(?!=)/, 'code')) {
      const ev = m[1] || m[2];
      // Only events that have an @event; others (resize, error, animationend, message…) have no LumenJS form.
      if (!/^(click|dblclick|scroll|keydown|keyup|input|change|focus|blur|submit|touchstart|touchend|mouseover|mouseenter|mouseleave|mousemove|mousedown|mouseup)$/.test(ev)) continue;
      report(offset, `a hand-made ${ev} listener`);
    }
  },
};
