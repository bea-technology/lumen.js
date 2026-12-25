// Standard HTML elements. Attributes on anything else (lmlst, a plugin's own tag, a custom element) belong to that
// component, so the event/directive rules leave them alone.
module.exports = new Set(
  ('a abbr address area article aside audio b bdi bdo blockquote body br button canvas caption cite code col colgroup data datalist dd del ' +
    'details dfn dialog div dl dt em fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr i iframe img input ins kbd ' +
    'label legend li main map mark menu meter nav noscript object ol optgroup option output p picture pre progress q s samp section select ' +
    'small source span strong sub summary sup table tbody td template textarea tfoot th thead time tr u ul var video svg path').split(' '),
);
