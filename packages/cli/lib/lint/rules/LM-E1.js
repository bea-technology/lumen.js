const HTML = require('../html-tags');
// "This is the complete list. Every name below is bound in the runtime: if it is not here, it does not fire."
// (reference §6.3). A misspelt or invented event (@submit, @mouseover, @keypress, @onClick) silently does nothing.
const EVENTS = new Set(
  (
    'click tap click2 tap2 click2hold tap2hold dblclick dbltap singleclick singletap taphold clickhold tap-start tap-move tap-end ' +
    'swipe swipe-up swipe-down swipe-left swipe-right swipe-end ' +
    'mouse-enter mouse-over mouse-out mouse-leave mouse-move mouse-down mouse-up ' +
    'scroll scroll-start scroll-end scroll-top scroll-bottom scroll-left scroll-right ' +
    'input change focus blur keyup keydown click-toggled modal-open modal-close modal-beforeclose ' +
    'browse-files files-added queue-changed file-removed upload-start file-uploaded upload-progress upload-complete upload-stop queue-empty ' +
    'drag drag-start drag-stop drop sort sort-start sort-update sort-change sort-stop sort-before-stop sl-select sl-unselect ' +
    'init before-render after-render orientationchange'
  ).split(/\s+/),
);
const INSTEAD = { submit: 'the form\'s o-sub / b-sub', mouseover: '@mouse-over', mouseenter: '@mouse-enter', mouseleave: '@mouse-leave', keypress: '@keydown', dblClick: '@dblclick', doubleclick: '@dblclick', longpress: '@taphold', hover: ':hover or @mouse-enter', load: '@after-render', mounted: '@after-render', ready: '@after-render' };

module.exports = {
  id: 'LM-E1',
  severity: 'error',
  title: 'An @event the runtime does not have',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §6.3',
  fix: 'use one of the events in reference §6.3 (it is the complete list)',
  EVENTS,
  check(file, { matches, report }) {
    for (const { m: tag, offset: at } of matches(/<([a-zA-Z][\w-]*)\b[^>]*>/, 'template')) {
     if (!HTML.has(tag[1].toLowerCase())) continue; // a component's own attributes (lmlst @query) are its business
     const re = /\s@([A-Za-z][\w-]*)\s*=/g;
     let m;
     while ((m = re.exec(tag[0]))) {
      const offset = at + m.index;
      let name = m[1];
      const guard = /^before-(.+)$/.exec(name);
      if (guard && EVENTS.has(guard[1])) continue; // @before-<event> guards
      if (EVENTS.has(name)) continue;
      const alt = INSTEAD[name] || INSTEAD[name.toLowerCase()];
      report(offset, `@${name} does not fire in LumenJS`, alt ? `use ${alt}` : undefined);
     }
    }
  },
};
