<!-- lumenjs:begin — this block is refreshed by `lm update-core`; put project notes BELOW the end marker -->
# AGENTS.md — LumenJS project

This is a **LumenJS V2** project (`@lmjs/cli` + `@lmjs/core`), written against **2.9.0**. LumenJS is not Vue and
not React: no virtual DOM, no components, no props. A view is HTML with `{{ }}` expressions; every top-level
`var`/`let`/`const` in its `<script>` is reactive; navigating swaps the rendered view.

Read before changing any `.view`:

- Short guide: https://lumenjs.com/llms.txt
- Full reference: https://lumenjs.com/llms/lumenjs.txt
- This file is also published at https://lumenjs.com/AGENTS.md

## The four roots

Everything on the page belongs to exactly one of these, and they are siblings, not nested:

1. **Layout** — `src/layouts/<name>.layout`: the shell. Holds widget regions, the view's body, and slots.
   Its own `<style>` block styles the shell.
2. **Widgets** — `src/views/widgets/<region>.view`: one persistent mount per region, kept (with its variables
   and DOM) across navigation. Put anything that must not flicker there: nav, sidebar, chat list, cart.
3. **View** — the route's view (`src/views/<name>.view`) and any sub-views it mounts. A sub-view has its own
   variables; it is rebuilt every time its host renders.
4. **Global** — `globals` (localStorage-backed), `cookies`, and whatever `src/index.js` sets up.

## Folder layout

```
src/index.html            the page: <div app></div>
src/index.js              start-up: Reactor({...}), helpers, auth
src/layouts/*.layout      shells: public.layout, app.layout ...
src/views/*.view          routes and sub-views
src/views/widgets/*.view  persistent regions of a layout
src/tpls/*.tpl            row templates (tpl="name" on a :for element)
src/css/, src/images/     assets
src/js/lm.js              the runtime, copied in — never edit it
```

## Commands

- `lm serve`: dev server. `lm build`: production build into `dist/` (it writes the release into a
  `<meta name="generator">` tag). `lm build --deploy`: build, then upload `dist/` using `config.json`'s `ftp`.
- `lm create -v name` / `-s name` / `-t name`: new view / sub-view / layout.
- `lm update-core` after upgrading `@lmjs/cli`: refreshes `src/js/lm.js`.
- Pin a version without a global install: `npx -y -p @lmjs/cli@<version> lm <command>`.
- Never put API secrets in `config.json`. Use `lm login` + `lm api set <name>`.


## src/index.js — start-up

```js
Reactor({
    App: '[app]',                 // the container in index.html
    defaultView: 'new_chat',      // what '/' renders
    authView: 'public_chat',      // shown in place of a requireAuth view when nobody is signed in
    auth: function () { return AI.auth.user(); },   // asked on every render; falsy = signed out
    init: function () { /* once, before the first render; `nodes` is ready here */ },
    tick: function () { },
    updateCheck: true             // false = no built-in "new version, reload" bar
});
```

Keys: `App`, `defaultView`, `authView`, `auth`, `init`, `tick`, `updateCheck`, `Base` (serve under a
sub-path), `subDirectory`.

## Routing: `nodes[]`

`nodes` is the URL path split on `/`. `/` gives `nodes[0] = defaultView`. **Only `nodes[0]` picks the view
file** — the rest of the path is yours to read:

- `/c/abc123` → `nodes = ['c', 'abc123']` → renders `src/views/c.view`, and the chat id is `nodes[1]`.
- `?q=1` → `View.params` (`{q: '1'}`) in the rendered view.
- `pushURL(path, data)` → the target view's `View.props` is `data`.
- `#fragment` only scrolls to an element; never route on it.
- Aliases are fine: rewrite `nodes[0]` in `init()` before the first render (`download` → `desktop`).
- Keep the state that identifies what you show (chat, product, order) **in the URL**, never in a global.

## Links and pushURL

```html
<a href="/c/{{ objectId }}" n1="{{ objectId }}">{{ title }}</a>
```

An in-app `href` is intercepted and pushed as a route. `target="_blank"` and `http(s)://` links leave the app.
From a script: `pushURL('/c/' + id)`, `pushURL('/c/' + id, {from: 'list'})`. A page change scrolls to the top
by itself (2.6.4+) — don't add your own; `st(selector)` scrolls inside a page.

## Views and sub-views

`src/views/x.view` is the route `/x`. Its first child may be a settings block:

```
<settings>
    layout: app,
    requireAuth: true
</settings>
```

`layout` picks the layout file; `requireAuth` asks the auth gate (below); `hasNav`/`hasHeader`/`hasFooter`/
`has<Region>` override the layout's widget regions.

A sub-view is an element with `view="name"`: it renders `src/views/name.view` with **its own** variables, and
is rebuilt every time its host renders. Hand it data at creation with `@init`:

```html
<div view="chatbox" @init="chatData"></div>
<script>
    function chatData() { return { chatId: nodes[1] }; }
</script>
```

The handler's plain-object return is merged into that instance's variables, synchronously (a Promise is not
awaited), and it is one-way: a sub-view cannot write its parent's variables. Reading a parent variable by
name needs no syntax at all.

## Layouts

- `<settings> layout: app </settings>` → `src/layouts/app.layout`. No line → `default`. A project with no
  `src/layouts/` gets the V1 shell (nav/header/body/footer).
- The layout is re-rendered only when its name changes; widget regions are reattached, never re-rendered.
  That is what makes layout switching the natural sign-in mechanism: public views ask for `public`,
  signed-in views for `app`.
- `<main body></main>` receives the view. `<nav nav>`, `<aside sidebar>` are widget regions.
  `<div slot="side"></div>` receives the view's `<slot name="side">`.
- Style the shell in the layout's own `<style>`, with logical CSS (`margin-inline`, `padding-inline`,
  `text-align: start`) so `dir="rtl"` mirrors the whole thing.

## Widgets (persistent regions)

- A **bare attribute** on a layout element declares a region: `<nav nav>`, `<aside sidebar>`, `<footer footer>`.
  The region `sidebar` is filled from `src/views/widgets/sidebar.view`.
- Per view: `hasSidebar: false` empties the region, `hasSidebar: "sidebar2"` uses
  `src/views/widgets/sidebar2.view`, and leaving it out means `true`.
- A widget is mounted **once per region** and keeps its variables and DOM across navigation; after a layout
  swap its existing nodes are reattached, not re-rendered. Anything that must not flicker (nav, chat list,
  cart, filters) belongs in a widget.
- Widgets and the view are siblings: a widget never sees a view's variables. Share through `globals`, the
  URL (`nodes`), or a small API call the widget makes itself.

## Slots

`<slot name="side">…</slot>` inside a view is injected into the layout's `[slot="side"]` element, after its
default content — the way one view adds a right pane or a toolbar to the shell without changing the layout.

## Templates

`tpl="name"` works **only on a `:for` element** and renders `src/tpls/name.tpl` per row (V1 projects may keep
templates in `src/comps/`). `comp=` no longer exists.

## State

- Top-level `var`/`let`/`const` in a view, sub-view or layout `<script>` is reactive. There is no `bind=`.
- `{{ }}` re-renders when a variable **named in it** changes: `{{ items.length }}` updates, `{{ total() }}`
  goes stale if `total()` reads `items` internally.
- `watch = { myVar: function () { … } }` runs a callback per variable.
- `globals` is the persisted, localStorage-backed store; `cookies` for small values. A nested mutation
  (`globals.x.y = 1`) needs `touch('x')` to fire a re-render; reassigning the variable does it too.
- `{{ }}` is a JavaScript expression, not a lookup: `{{ lang == 'ar' ? 'marhaba' : 'hi' }}`, `{{ translate('hi') }}`, `{{ items.filter(i => i.on).length }}` and `{{ prices[size] }}` all work. It re-renders on the names written inside it (not on what a called function reads), and a statement (`{{ if (x) … }}`) does not compile: use a ternary or a `:if`.
- `{{ }}` output is rendered as HTML, not text: escape anything that came from a user.
- `:if="!loading && rows.length"` is read as written (2.14.1+). One thing differs from JavaScript: a leading `!` covers its whole
  first term, so `!kind == 'x'` is `!(kind == 'x')`; write `kind != 'x'`.
- Directives: `:if` / `:else-if` / `:else`, `:for="list as item"` (with `:for-limit`, `:for-offset`, `:for-if`).
  Attribute order is priority: `<i :if="a" :for="xs as x">` gates the loop, `<i :for="xs as x" :if="x.on">`
  filters rows.
- Changing the loop variable (`@click="t.done = !t.done"`) writes back into the list when the list is a
  variable (2.5.5+). Looping over a computed list (`todos.filter(...)`) gives copies.

## Events — every one is built in

`@event="fn"` calls `fn(ev, el)`; `el` is the wrapped element (`el.hasClass(...)`, `el.addClass(...)`,
`el[0]` for the DOM node).

**The parentheses decide the arguments.** `@click="save"` runs `save(ev, el, …extra)`;
`@click="save()"` runs `save()` with **nothing** — the parentheses replace the default arguments, `ev` and
`el` included; `@click="save(el)"` passes `el` alone and `@click="save('x')"` passes `'x'`. An event that
carries more passes it in order after `el`: `files` and then `file`/`removedfile` for the uploader, `ui`
for drag and sort, `data` for `@sl-select`, `modal` for the modal events, `vrs` for `@init`. Declare only
the parameters you use — `function uploaded(ev, el, files, file){ … }`.

**This is the whole list** — a name that is not here does not fire. Every one comes with an
example, below the table (the full reference is https://lumenjs.com/llms.txt §6.3).

| Attribute | Fires |
|---|---|
| `@click` | click **or** tap (a tap runs it once, never twice) |
| `@tap` | a real tap (touch only) |
| `@dblclick` / `@dbltap` | double click / double tap |
| `@singleclick` / `@singletap` | a click that was not a double |
| `@taphold` / `@clickhold` | a held press |
| `@click2` / `@tap2`, `@click2hold` / `@tap2hold` | two-finger tap, two fingers held |
| `@tap-start`, `@tap-move`, `@tap-end` | finger down, moving, lifted |
| `@swipe`, `@swipe-up`, `@swipe-down`, `@swipe-left`, `@swipe-right`, `@swipe-end` | the gesture, on the element that receives it |
| `@mouse-over` `@mouse-out` `@mouse-enter` `@mouse-leave` `@mouse-move` `@mouse-down` `@mouse-up` | mouse, hyphenated (`@mouse-over`, never `@mouseover`); down/up answer touch too |
| `@scroll` | every scroll event, the page's included |
| `@scroll-start` / `@scroll-end` | the first / last scroll of a burst (150 ms of quiet between them) |
| `@scroll-top` `@scroll-bottom` `@scroll-left` `@scroll-right` | that edge was reached (checked at `@scroll-end`) |
| `@input` `@change` `@focus` `@blur` `@keyup` `@keydown` | form and keys; a form submits through `o-sub`, there is no `@submit` |
| `@click-toggled` | after a `tgl` / `t` / `actv` / `actvt` element, or the `.navTgl` drawer button, applied its class change |
| `@modal-open` `@modal-close` `@modal-beforeclose` | modals; `return false` in beforeclose keeps it open |
| `@browse-files` `@files-added` `@queue-changed` `@file-removed` `@upload-start` `@file-uploaded` `@upload-progress` `@upload-complete` `@upload-stop` `@queue-empty` | the `up` uploader |
| `@drag` `@drag-start` `@drag-stop` `@drop` `@sort` `@sort-start` `@sort-update` `@sort-change` `@sort-stop` `@sort-before-stop` | drag/sort, with `ui` as the third argument and the bare `drag`/`sort` attribute on the element |
| `@sl-select` / `@sl-unselect` | Select2, called `(ev, el, data)` |
| `@init` | a sub-view's entry point; returns its starting data |
| `@before-render` / `@after-render` | around a `:if` / `:for` / `:else` render, and `@after-render` on mount |
| `@orientationchange` | the phone was rotated |
| `@before-<event>` | a guard that runs first; `return false` cancels the real handler |

Modifiers chain onto the attribute: `@click.stop` (preventDefault first), `@click.up` (let it bubble),
`@click.confirm` / `@click.econfirm="Delete this?"`, `@click.acl="mayRun"`, `@click.rcl="afterwards"`.
A bare `stop` attribute stops propagation for every handler on the element.

Every one, with an example:

```html
<!-- click and tap: @click answers the finger too, so a tap never runs twice -->
<button @click="save">Save</button>
<a @tap="open(nodes[1])">Open</a>
<img @dblclick="zoom" @dbltap="zoom" src="/card.png">
<li @singleclick="pick(ev, el)" @singletap="pick(ev, el)">one, not two</li>
<div @taphold="confirmDelete(ev, el)" @clickhold="confirmDelete(ev, el)">hold to delete</div>
<div @click2="zoom(ev)" @tap2="zoom(ev)">two fingers</div>
<div @click2hold="menu(ev)" @tap2hold="menu(ev)">two fingers, held</div>
<div @tap-start="track(ev)" @tap-move="track(ev)" @tap-end="drop(ev)">draw</div>

<!-- swipe: on the element that receives the gesture -->
<aside sidebar @swipe-left="closeDrawer" @swipe-right="openDrawer" @swipe-end="settle(ev)">…</aside>
<div class="card" @swipe="onSwipe(ev)" @swipe-up="next()" @swipe-down="prev()">…</div>

<!-- mouse: hyphenated, never @mouseover; down and up answer touch as well -->
<div class="card" @mouse-enter="el.addClass('lit')" @mouse-leave="el.removeClass('lit')">…</div>
<td @mouse-over="hint(row)" @mouse-out="hint(null)" @mouse-move="follow(ev)">…</td>
<div @mouse-down="grab(ev)" @mouse-up="release(ev)">…</div>

<!-- scroll: el is what scrolled; the page's own scroll arrives with el = <html> -->
<div class="chat" @scroll-start="pinned = false" @scroll-bottom="pinned = true">…</div>
<div class="list" @scroll="el.hasClass('moved') || el.addClass('moved')">…</div>
<div class="feed" @scroll-end="save()" @scroll-top="refresh()">…</div>
<div class="strip" @scroll-left="prev()" @scroll-right="next()">…</div>

<!-- forms and keys: there is no @submit, a form submits through o-sub -->
<input @input="search(ev.target.value)" @change="commit(ev.target.value)"
       @focus="el.addClass('on')" @blur="el.removeClass('on')"
       @keyup="onEsc(ev)" @keydown="onTab(ev)">

<!-- toggle: the class is already applied when the handler runs -->
<button class="navTgl" @click-toggled="if (el.hasClass('on')) loadPane()">Menu</button>

<!-- modal: a beforeclose handler that returns false keeps it open -->
<button modal="sheet" @modal-open="loadSheet()">Details</button>
<button close-modal @modal-close="cleanup()">×</button>
<button close-modal @modal-beforeclose="keepOpenIfDirty">Close</button>

<!-- uploader, the up element: the file list is the third argument -->
<div up @browse-files="browse(ev, el, files)" @files-added="added(ev, el, files)"
     @queue-changed="sync(ev, el, files)" @file-removed="removed(ev, el, files)">
    <div drpzn @drop="dropped(ev, el, files)">Drop files</div>
</div>
<div up @upload-start="busy(true)" @upload-progress="progress(ev, el, files)"
     @file-uploaded="done(ev, el, files)" @upload-complete="busy(false)"
     @upload-stop="busy(false)" @queue-empty="idle()">…</div>

<!-- drag and sort: ui is the third argument, the bare attribute marks the element -->
<div drag @drag-start="grab(ev, el, ui)" @drag="move(ev, el, ui)" @drag-stop="rest(ev, el, ui)">…</div>
<div sort @sort-start="lock()" @sort-update="preview(ev, el, ui)" @sort-change="saveOrder(ev, el, ui)"
     @sort-stop="unlock()" @sort-before-stop="keepOrder">…</div>

<!-- Select2 -->
<select sl multiple @sl-select="tagged(ev, el, data)" @sl-unselect="untagged(ev, el, data)">…</select>

<!-- lifecycle: @init hands a sub-view its starting data, as a returned object -->
<div view="chatbox" @init="chatData"></div>
<div :if="open" @before-render="measure" @after-render="focusFirst">…</div>
<div :for="rows as row" @after-render="wireChart">…</div>

<!-- device -->
<flx @orientationchange="relayout()">…</flx>

<!-- guard: runs first, return false cancels the real handler -->
<button @before-click="isDirty" @click="go">Continue</button>
```

## Server data

- `API.get(url)`, `API.post(url, data)`, `API.put`, `API.patch`, `API.delete` — all promises.
- `LIVE` is the runtime's live socket (advanced); `cl()` is `console.log`.

## Auth — the built-in gate, no `/signin` route

- `Reactor({ auth: fn, authView: 'name' })`; `auth()` is asked on every render and returns the signed-in
  person or something falsy.
- A view whose settings say `requireAuth` and a falsy answer is **not rendered**: the runtime renders
  `authView` in its place, **with the URL unchanged**, and passes `View.props = {redirect: nodes[0], data}`.
- `authView` must not itself require auth — it is the public page (sign-in card, marketing content).
- After a successful sign-in, navigate again to the path that is already in the address bar, so the whole
  route survives:

```js
pushURL(location.pathname.replace(/^\/+/, ''));   // '/c/abc' → c.view with nodes[1] = 'abc'
```

Never `pushURL(View.props.redirect)`: that is only `nodes[0]` and drops the id.

## Active nav: `n0` – `n9`

Put `nK="value"` on any element. After **every** render the runtime compares `nodes[K]` with the attribute
and adds the class `active` on a match, removes it otherwise:

```html
<nav>
    <a href="/services" n0="services">Services</a>
    <a href="/account"  n0="account">Account</a>
</nav>
<aside>
    <a href="/c/{{ objectId }}" n1="{{ objectId }}">{{ title }}</a>
</aside>
```

- Several values are allowed: `n1="abc,def"`.
- It runs over the whole document on every navigation, so layout and widget links stay correct without code.
- It only sets the class `active` — style `.active` yourself.

## Events and directives

`@event="handler"` binds a DOM event to a function defined in the file's `<script>`; `@init` is the sub-view
data hook (above), and `@before-render` / `@after-render` run around a render.

| Attribute | What it does |
|---|---|
| `t="css"` / `tcn="cls"` | click toggles class `active` (or `cls`) on the matching element(s) |
| `tgl="cls"` | click toggles `cls` (plus `toggled`) on the element itself |
| `actv="css"` | click: remove `active` from `css`, add it here — use for tab bars |
| `actvt="css"` | same, but this element toggles |
| `acl="css"` / `aclcn="cls"` | click adds a class (default `active`) |
| `rcl="css"` / `rclcn="cls"` | click removes it; with both, attribute order decides the winner |
| `h="css"` / `s="css"` | hide / show matching elements (order matters) |
| `stop` | stop the event from bubbling |
| `confirm="text"` / `econfirm="js"` | ask before acting / run JS before acting |
| `ctc="css"` | copy that element's text to the clipboard |
| `st="css"` | scroll to the element (smooth) |
| `:hover="css"` | inline style while hovered or touched |
| `alert="text"` (`alert-type`, `alert-icon`) | show a notice |
| `modal="id"` (`modal-title`, `modal-description`, `modal-icon`, `modal-align`, `modal-spacing`, `modal-ov`, `modal-class`) | open a modal; hooks `@modal-open`, `@modal-close`, `@modal-beforeclose` |
| `ci="css"` | collect the named fields of the closest form |

`@scroll`, `@scroll-start`, `@scroll-end` and `@scroll-top` / `-bottom` / `-left` / `-right` fire on the element that
scrolls — `el` is the scroller, `<html>` when the page itself scrolls (the same attribute on `<body>` is honoured too).
`scroll-start` opens a burst; the others are evaluated 150 ms after the last scroll. `@click-toggled` fires once `t` / `tgl` / `actv` / `acl` has applied a class, so a handler reads the new state with
`el.hasClass(...)`; `@before-click-toggled` guards it.

## Loaders and the update notice

`_loader.show()` / `_loader.hide()` for the full-screen wait state, `wait()` / `resume()` around long work,
`lmCheckForUpdate()` forces the built-in check. With `updateCheck` on, the runtime notices a new build and
offers a reload by itself — don't build your own.

## Built-in features (from `@lmjs/core` 2.9.0)

App lifecycle: `Reactor` (App, defaultView, authView, auth, init, tick, updateCheck, Base, subDirectory),
`globals`, `cookies`, `touch()`, `watch`.

Routing and navigation: `nodes[]`, `View.params`, `View.props`, `pushURL()`, in-app `<a href>`, automatic
scroll-to-top on a page change, `st()`, `#fragment` scrolling, `defaultView`, `init()` aliases.

Structure: layouts (`src/layouts`), views (`src/views`), sub-views (`view=`), widget regions
(`src/views/widgets`, `has<Region>`), slots, templates (`src/tpls`, `tpl=` on `:for`), the V1 fallback shell.

Rendering: `{{ }}` expressions, reactive top-level variables, `:if` / `:else-if` / `:else`, `:for` with
`as`, `:for-limit`, `:for-offset`, `:for-if`, HTML output from values, attribute-order priority.

Interaction: `@events`, `t` / `tcn`, `tgl`, `actv` / `actvt`, `acl` / `rcl` (+`cn`), `h` / `s`, `stop`,
`confirm` / `econfirm`, `ctc`, `st`, `:hover`, `alert*`, modals with their hooks, `ci`.

Data and platform: `API.get/post/put/patch/delete`, `LIVE`, `cl()`, `_loader.show/hide`, `wait()` / `resume()`,
`lmCheckForUpdate()`, `updateCheck`, the built-in update bar, `<meta name="generator">` with the release.

Auth: `requireAuth`, `authView`, `auth()`, `View.props.redirect`, no page reload.

## Roxyon Base: rx.js only

The backend is [Roxyon](https://roxyon.com) Base, and the browser talks to it through **rx.js 2.0.5** (loaded in `index.html`, set up
once in `src/index.js` by `lm create`):

```html
<script src="https://cdn.roxyon.com/libs/rxjs/2.0.5/rx.js" type="text/javascript"></script>
```

```js
var rx = new RX({
    publishableKey: "rxpk_...",              // the project's publishable key (config.json)
    onSignedOut: function () { window.location.href = "/login"; }
});
```

- Sign-in is by email code: `rx.login({ email })` → `{ challengeId }`, then
  `rx.login({ challengeId, code })` → `"success"`.
- The session is rx.js's own (device token, renewal, sign-out). Ask it: `rx.isLoggedIn()`, `rx.me()`,
  `rx.logout()`, `onSignedOut`. **Never** put a token or user object in `sessionStorage` / `localStorage`,
  and never write your own `fetch`/XHR to the Base API (`beaapis.com`, `/2/`, `rx.roxyon.com`).
- Data: `rx.get/post/put/patch/delete("/ClassName", data)`; a failed call resolves as `{ error, code }`.
- A contact form: `rx.contact({ name, email, subject, message })`.
- `auth()` in `Reactor(...)` returns `rx.isLoggedIn()` — the gate is `requireAuth` + `authView`, never a
  hand-made redirect.

## Lists: `lmlst` — paging, search, big data

Records are listed with `<lmlst>`. A `:for` over a server answer is a bug: it renders every row at once and
has no paging.

```html
<lmlst @query="queryList" :config="myConfig" class="data_list ph25"></lmlst>
<script>
    var myList;
    var myConfig = {
        order: { column: "objectId", order: "desc" },
        show: 20,                       // rows per page
        page: 1,
        columns: [],                    // or a custom row (itemPlaceholder / gridPlaceholder)
        viewType: 'dataGrid',
        pagination: { middle: "..." },
        emptyRender: function () { return `<div class="p40 c fs15">Nothing yet</div>`; },
        itemPlaceholder: function (key, item) { return `<span style="color:#ccc">---------</span>`; }
    };
    function queryList(ev, el, list, config, type) {
        myList = list;
        rx.get("/Products", {
            fields: "*",
            limit: config.show,
            offset: (config.page - 1) * config.show,
            count: 1,
            where: {}
        }).then(function (r) {
            config.total = r.count;     // the full count, for the pager
            list.setData(r.results);    // only this page
        });
    }
    // a search box: myList.config.page = 1; myList.refresh();
</script>
```

- `@query` is called with `(ev, el, list, config, type)` — fill `config.total` and call `list.setData(rows)`.
- Paging, the pager, the empty state and the loading placeholders are the component's; do not rebuild them.
- `:for` stays for short, local arrays; anything from the server goes through `lmlst`.

## Modals: `modal="id"` — never hand-built

```html
<button modal="add_domain" modal-class="modal-class">Add a domain</button>
```

- The modal's body is its own view file under `src/views/modals/`; a fixed overlay with your own show/hide
  variable, `position: fixed` panel, or a `hide` class toggled from JS is a bug — `lm lint` (LM-M1) fails it.
- Hooks: `@modal-open`, `@modal-close`, `@modal-beforeclose`; attributes `modal-title`,
  `modal-description`, `modal-icon`, `modal-align`; `close-modal` closes from inside.
- The modal system handles the backdrop, the escape key, scrolling, focus and re-render after navigation.

## MobiusCSS: use its classes before writing CSS

`index.html` loads MobiusCSS 1.0.0 from the Roxyon CDN — the same class kit the Roxyon console is built
with — so the layout classes already exist:

```html
<link href="https://cdn.roxyon.com/mobius/1.0.0/mobius.css" rel="stylesheet" type="text/css" />
```

- Look for a class before writing one: `container`, `row`, `col-*`, `btn` (+ `sbtn`), `card`, `table`,
  spacing helpers (`pt100`, `mt10`, `ph25`, `pv20`, `p20`, …), `fs12`–`fs32`, `b`/`b600`, `cw`, `cap`,
  `round`, `round2x`, `pointer`, `_cgr`, `_vh`; flex helpers on `<flx>`.
- `src/css/styles.css` is for what MobiusCSS does not have — never copy a Mobius rule into it.
- **Reading text is left-aligned: put `.l` on its wrapper (`.r` in Arabic RTL layouts).** MobiusCSS centers
  the body on purpose (`text-align: center` on `body`) so `.flexi` and `.container` (inline-block) sit in the
  middle of the page. Every block of reading text — paragraphs, lists, forms, tables, cards with text,
  descriptions — gets `.l`; only headings and hero lines that should be centered stay without it. Never
  remove the centering from `body` or override it in project CSS, and never change the published mobius
  1.0.0 file.

```html
<section class="container">
  <h1 class="fs32 b600">Our story</h1>   <!-- a heading: centered as designed -->
  <div class="l">                        <!-- reading text: left-aligned (.r in Arabic RTL) -->
    <p>Everything we make starts in one small workshop...</p>
  </div>
</section>
```

- `lm lint` errors when `index.html` does not load MobiusCSS.

## Gone in V2 — never use

- `bind=` — top-level variables are reactive by themselves.
- `comp=` — removed in 2.4.1; use `tpl=` (row templates) or `view=` (sub-views).
- `:data="name"` — sub-view data goes in through `@init` returning an object.
- `session` — there is no `session` global. A signed-in user's session belongs to rx.js (Roxyon Base): ask
  `rx.isLoggedIn()` / `rx.me()`, and never copy a token or user into `sessionStorage` / `localStorage`.
- `data-into` — dead code, it does nothing.

## Rules that are easy to get wrong

- `nodes[0]` picks the view file and nothing else does: `/c/abc` is `c.view` with `nodes[1]`; there is no
  nested route table.
- A widget keeps its state across navigation — never put "which chat is open" in a widget variable; read
  `nodes[1]`.
- A sub-view is rebuilt on every host render and has its own variables: read `nodes` inside it instead of
  passing the id down where you can.
- After sign-in, re-navigate to `location.pathname`, not to `View.props.redirect`.
- `{{ }}` output is HTML; escape user text.
- A `{{ }}` only listens to the variables named inside it.
- `tpl=` only on a `:for` element.
- Use `?query` for state that must survive a reload; `#fragments` only scroll.
- One `active` class is shared by `n0`-`n9` and the `t`/`actv`/`acl` directives — use `active` in your CSS.
- Never put API secrets in `config.json`; `lm login` + `lm api set <name>`.

## `lm lint` — the rules are checked, not just written

`lm build` runs `lm lint` first and **stops on an error**. Each finding names the file and line and says the right
LumenJS way; fix from it, then build again. `lm lint --json` gives the same for an agent.

- Errors that were already in a project when the linter arrived are recorded once in `.lumenjs/lint-baseline.json`
  and shown as **known**: fix them whenever you touch that file, then delete the entry. Never add entries by hand
  to get a build through.
- Routing (LM-R*): a section comes from `nodes[n]`, never a variable set from `location`; links are `<a href>` or
  `pushURL`; menus mark the current item with `nK`.
- Drawing (LM-D*): no `innerHTML`, no `.hidden =` / `.textContent =` / `.style.display =` from script, no big
  `src/js/*.js` that builds screens — put it in the template (`{{ }}`, `:if`, `:for`, `tpl=`) and in sub-views.
- Events (LM-E*): only the events in "Events — every one is built in" exist; no `addEventListener` for events
  that have an `@event`.
- V2 (LM-V*): no `bind=`, `comp=`, `:data=`, `session`; `tpl=` only on `:for`; no own scroll-to-top; `@init`
  returns a plain object.
- Roxyon Base and the kit (LM-B*, LM-L1, LM-M1, LM-S1): a token or user kept in sessionStorage/localStorage, or
  your own fetch/XHR to the Base API (LM-B1); a Base call without rx.js ≥ 2.0.5 loaded (LM-B2); a `:for` over
  server data with no `:for-limit` and no `lmlst` (LM-L1); a hand-built modal instead of `modal="id"` (LM-M1);
  an `index.html` that does not load MobiusCSS (LM-S1).

## Use what it has — on the current version

Before writing any custom code, check the list above. If LumenJS does it, use it: a mount point, a lifecycle shim
or a hand-rolled router is a bug, not a feature. Three that were re-invented and must not be again — routing
(`nodes[]` + `pushURL`), the auth gate (`requireAuth` + `authView`), and the chat rail (`n1` + plain links).

*Before building or editing any [Roxyon](https://roxyon.com) LumenJS site, check the latest `@lmjs` version with one registry lookup
(`npm view @lmjs/core version`) and update first if the project is behind.*

One lookup, not a version hunt. No task is "upgrade to X" on its own: the build always takes the latest, and being
behind is a defect in the project, not a decision to make. `src/js/lm.js` is the truth for what this project
actually runs; `lm update-core` moves it to the published release.

---

Published for outside agents: this file ships into every project `lm create` makes (`lm update-core` adds it
to an existing one). Online, condensed: https://lumenjs.com/llms.txt. Online, long form with the source
references: https://lumenjs.com/llms/lumenjs.txt, **§14 "App shells"**.
Written against `@lmjs/core` 2.9.0 — check `lm --version` before relying on a version-specific detail.

## Search engines, shared links and AI assistants

Most robots run no scripts. `lm build` gives them a basic copy of every fixed page (title, description, text). For the full
page as people see it, item pages from a database included, run the reader on the server that holds the site
(Node 18+ and Chrome or Chromium):

1. `"reader": true` in `config.json`, then `lm build`. Apache: the rule is in `dist/.htaccess` (needs `mod_proxy_http`).
   nginx: add the two parts of `nginx-reader.conf` to the server's config.
2. On the server: `npx @lmjs/cli reader yoursite.com www.yoursite.com` (`--service` prints a systemd service for it).
3. Check: `curl -A Googlebot https://yoursite.com/some-page` shows the page's words.

Set `reader` only where a reader runs: with nginx, robots get the basic page while it is down; Apache answers them 503.

**PHP hosting without Node** (Apache or LiteSpeed): the reader runs on any other machine of yours, and the site asks it through PHP.

1. On that machine: `npx @lmjs/cli reader yoursite.com www.yoursite.com --name reader.example.com`, with
   `https://reader.example.com` sent on to `127.0.0.1:3120` by its web server.
2. `"reader": {"php": "https://reader.example.com"}` in `config.json`, then `lm build`: it adds `reader.php` and its rule to
   `dist/`. No Node, Chrome or `mod_proxy` is needed on the hosting. Own `.htaccess`? `lm reader --php https://reader.example.com`
   prints both.

`reader.php` keeps a copy of each page. While the reader is away, robots get that copy or the site's own basic page, never an
error. PHP cannot draw a LumenJS page by itself (that takes a browser), so with no reader anywhere robots keep the basic copy.

Sites hosted on [Roxyon](https://roxyon.com) need none of this.

<!-- lumenjs:end -->
