# @lmjs/cli

## 2.16.0

### Minor Changes

- The page reader works for sites on plain PHP hosting (Apache or LiteSpeed), without Node, Chrome or `mod_proxy` there:
  `"reader": {"php": "https://reader.example.com"}` in config.json makes `lm build` add `reader.php` and its rule. It asks a
  reader on another machine, keeps a copy of each page, and gives that copy or the site's own basic page while the reader is
  away. `lm reader --php <address>` prints both.
- `lm reader --name reader.example.com`: one reader serves sites that live on other servers.

## 2.15.0

### Minor Changes

- `lm reader <site>`: LumenJS has its own page reader. Search engines, link previews (WhatsApp, Facebook, X) and AI
  assistants mostly run no scripts; the reader opens each page in a real browser on your server and gives them the finished
  page, read again every 2 hours and at once when a link is shared. Item pages, titles, pictures, the sitemap and 404s
  come by themselves.
- `"reader": true` in config.json: `lm build` writes the rules that send robots to it, in `.htaccess` (Apache) and
  `nginx-reader.conf` (nginx). Off by default; `lm reader --nginx` and `--apache` print them.

## 2.14.5

### Patch Changes

- Ships the `@lmjs/core` 2.14.5 runtime: pages with lists and `:if` blocks no longer slow down with use, and a sub-view's
  script runs once per mount.

## 2.14.4

### Patch Changes

- A site that names itself only in `src/index.html` keeps its `<title>` and description. Since 2.14.0 such a build wrote an
  empty `<title>`, so browser tabs and search results showed no name. Rebuild to fix a site built with 2.14.0 to 2.14.3.

## 2.14.3

### Patch Changes

- A rule that is new in the linter no longer stops an existing project from building: what was already there is recorded as
  known the first time that rule runs, as on a project's first gated build. New code is still held to every rule.

## 2.14.2

### Patch Changes

- Ships the runtime of `@lmjs/core` 2.14.2 (links with an unusual query, like those shared from Instagram, no longer open a blank page).

## 2.14.1

### Patch Changes

- Ships the `@lmjs/core` 2.14.1 runtime: `:if="!a && b"` is read as written, and `<settings>` works with or without
  braces.

## 2.14.0

### Minor Changes

- `lm build` writes a tiny `app-version.json` (build stamp) at the site root, which an open page polls for a new
  deploy instead of downloading `index.html`, and publishes machine-readable files for crawlers and AI agents:
  `llms.txt`, `llms-full.txt`, `md/<route>.md` and a static `<route>.html` per page, with robots.txt naming the AI
  crawlers. `@lmjs/core`'s update check reads `/app-version.json` first and falls back to the page (new
  `versionUrl` option).

## 2.13.0

### Minor Changes

- The Roxyon kit (D-20261216-08). The project template and AGENTS.md now carry it: `src/index.html` loads rx.js 2.0.4
  (`https://cdn.roxyon.com/libs/rxjs/2.0.4/rx.js`) and MobiusCSS 1.0.0; `src/index.js` is the one-line
  `new RX({ publishableKey, onSignedOut })`, sign-in through rx.js. AGENTS.md gains four sections with working
  examples: *Roxyon Base through rx.js only* (the session is rx.js's own — never a token or user in
  `sessionStorage`/`localStorage`, never your own `fetch` to the Base), *Lists: lmlst* (a list that can grow past ~20
  rows pages, searches, loads more), *Modals* (`modal="id"` + hooks, views in `src/views/modals/`) and *MobiusCSS*
  (its classes before writing CSS). `lm lint` gains five rules, 22 in all: LM-B1 (a token or session in storage, or a
  `fetch`/XHR to the Base API), LM-B2 (talking to the Base without rx.js ≥ 2.0.4), LM-L1 (a `:for` over a server
  answer instead of `lmlst`; a warning for a local `:for` with no `:for-limit`), LM-M1 (a hand-made modal instead of
  `modal="…"`), LM-S1 (`index.html` that does not load MobiusCSS). A rule can report one finding softer than its own
  severity. Core: `getURLNodes()` no longer needs `appSettings.Base`.

### Patch Changes

- Updated dependencies
  - @lmjs/core@2.13.0

## 2.12.0

### Minor Changes

- `lm lint`: the LumenJS linter. `lm build` runs it first and stops on an error (`--no-lint` for an emergency). 17 rules:
  routing (a section picked from a variable instead of `nodes[]`, navigation by `location`/`history`, reading
  `location.pathname`, click handlers that only navigate, menus without `nK`), drawing (`innerHTML`, DOM show/hide/fill,
  big UI-building scripts, very long views), V2 syntax (`bind=`, `comp=`, `:data=`, `session`, `tpl=` without `:for`,
  own scroll-to-top, async `@init`) and events (unknown `@event`s and `:directive`s, hand-made listeners). Each finding
  names file:line and the right way; `lm lint --json` for agents. An existing project's errors are recorded once in
  `.lumenjs/lint-baseline.json` as "known", so no live site stops building; new errors stop the build. Rules are one file
  each with bad/good fixtures (`lib/lint/rules/README.md`). `lm update-core` now refreshes the LumenJS block of AGENTS.md
  (project notes after the end marker are kept; a hand-written file is never touched). Core: version moves with the CLI.

### Patch Changes

- Updated dependencies
  - @lmjs/core@2.12.0

## 2.11.0

### Minor Changes

- fff64da: New feature: persistent layout widgets (`_vt.Widgets`), generalizing V1's
  `hasNav`/`hasHeader`/`hasFooter` auto-widget-loading past its fixed 3-region
  list. Any bare attribute on a layout element (e.g. `<nav nav>`) now declares
  a named widget region, filled by default from `src/views/widgets/<name>.view`
  (override with `<settings>{ hasNav: "custom-name" | false }</settings>` on
  any view using that layout). Unlike the main `[body]` content, a widget's
  DOM and reactive state persist across navigation — it only re-mounts when
  what should actually be there changes, not on every page change.

  Also included:

  - Removed a leftover debug statement (`cl(arguments)`) that had been
    logging on every single-page navigation since `2.0.0`.
  - `lm create`'s default scaffold now includes `@iconify/iconify` as a
    dependency, so the icons already used in the generated `home.view`
    (previously silently blank) render correctly out of the box.
  - The cached stylesheet `lm create` seeds new projects from is now named
    `mobius.css` instead of `bea.css`, matching the framework's own name for
    it rather than the legacy V1 filename. Only affects newly-scaffolded
    projects — existing projects' own `src/css/bea.css` is untouched.

- 3351410: V1 compatibility: an unmodified V1 LumenJS site now runs on V2. Verified
  against the full V1 lumenjs.com archive: 31/31 routes render with zero
  errors in real Chrome, under both `lm serve` and `lm build`. `bind=` stays
  dropped, by design.

  Fixed (these broke real V1 sites):

  - `@input`/`@change`/`@blur`/`@focus`/`@keyup`/`@keydown` and all six
    `@swipe*` events never fired. They are bound with a comma-list `@`
    selector, which fell through to native `closest()`, and that can't see
    `@`-attributes. `@focus`/`@blur` also reported `focusin`/`focusout`.
  - Backtick nested mustaches (`{{arr[`idx`]}}`, `` {{`index`*10}} ``, 100+
    real uses): names inside backticks weren't collected, so they weren't
    reactive, and a mustache whose only names were inside backticks never
    rendered.
  - `<settings>{requireAuth: true}</settings>` was parsed but never enforced.
    It is now gated on `Reactor({auth})` and redirects to `authView` with
    `{redirect, data}`, as V1 did.
  - A nested subview rendered before its parent subview's script ran.
  - A bare `:for` missed item keys added in the same tick as the assignment.
  - `$.fn.priorityOn` threw under the lightweight runtime.

  Added:

  - `tpl=`/`comp=` inline includes on any element (from `src/tpls/` or
    `src/comps/`, `<style>` allowed).
  - V1's `lmlst` / `__myList` data grid.
  - A built-in nav/header/body/footer layout when a project has no layouts.
  - `index.html` compatibility at serve/build time: `/js/bea.js` → `/js/lm.js`,
    and the V1 CDN runtime and raw `/index.js` tags are dropped.
  - Plugin auto-detection from project code (Flickity, Select2, datetimepicker,
    Rellax, ...), plus real jQuery + jquery-form when needed.
  - `bea.css`, missing `styles.css` and missing `src/js/lm.js` all build.
  - A broad jQuery-shim expansion: positional and form pseudo-selectors,
    traversal/effects methods, a real `.off/.unbind/.one/.live/.die`,
    `.trigger()` extra args, `$.ajax`/`$.get`/`$.post`/`$.param`, and
    `.data()` caching.
  - Mustaches naming something defined nowhere stay literal (V1 prose/code
    samples).

- bf524b6: V1 parity release. Every V1 site was run through the new `tools/migration-check` crawler (V1 vs V2 in real
  Chrome) and through a feature showcase built from patterns found across all V1 sites; each fix below was checked
  against what the real V1 CLI does and has a test that fails without it.

  Restored V1 behaviour:

  - **`[reactive]` markup inserted at runtime is rendered** (`$(x).append('<div reactive>…')`, "load more" lists,
    DataTable renderers): `:for` + `:for-limit`/`:for-offset`, `:if`/`:else`, `{{…}}` in text and attributes,
    `@events`; plugins inside the chunk are initialized; it re-renders when a variable it reads changes.
  - **Inline handlers see `el`, `ev`, `n`, `arg1..3`**: `@click="save(el, ev)"`, `@click="el.addClass('on')"`,
    `@keydown="ev.key == 'Enter' && go()"` silently did nothing.
  - **`:for-limit` / `:for-offset` accept mustaches** (`:for-offset="{{(page - 1) * 15}}"`) and re-render when the
    variables in them change; they rendered an empty list.
  - **Constant mustaches render** (`{{2+3}}`, `{{Math.max(a,b)}}`, `data-x="{{1+1}}"`); they rendered blank.
  - **`` `{{expr}}` `` in an attribute drops that pair of backticks**, as V1 did.
  - **`async function` / `function*` in a view script are window globals**, so `onclick=` and other scripts can
    call them.
  - **`globals` is saved to localStorage on change** (nested changes included) and survives a reload.
  - **A page variable change reaches the sub-views and sub-sub-views that display it.**
  - **Modal views get `props.modal`** (what `@modal-open` returned, the same object, so the modal can write back),
    and render after `@modal-open` has run.
  - **`@sl-select` / `@sl-unselect` fire on Select2 selections** (the select2 bridge was missing).
  - **Upload `@files-added` / `@upload-*` events fire**: the upload worker was never started; it now starts when the
    page has an uploader.
  - **Inline `<svg>` in a view draws**: SVG elements are created in the SVG namespace (`viewBox` keeps its case,
    `xlink:href` works, `<foreignObject>` content is HTML), and `@events` work on SVG elements.
  - **`@click` on the `:for` element itself sees the row** (`<li :for="rows as r" @click="picked = r.id">`); it threw
    "r is not defined" silently. Inline handlers now read and write each name where it lives (row, then the
    enclosing view).
  - **An aliased loop exposes each item's own fields** (`:for="sectors as sector"` with `{{Text}}`), as V1's
    `createClone` did; only the bare form did in V2, so such rows rendered empty.

  Fixes:

  - With the same sub-view mounted twice, `@click="inc()"` ran the last-mounted instance's function; it now runs
    the clicked instance's.
  - `@init` on a `view=` element inside a `:for` row now receives the row's alias and index.
  - A double-tap right after tapping another element was lost.
  - A quoted attribute value spanning several lines was cut at the first newline by the view compiler, and the rest
    became stray attributes (a long `data-x="{{ a ?\n b : c }}"`).
  - `lm build` / `lm serve` compiled `<script src>` tags that are inside an HTML comment in `index.html`.
  - `:for` rows: a missing field renders blank, row refresh after mutation, nested updates; null/undefined
    mustaches render blank; leading-`!` `:if`; proxy descriptor/identity/built-in/foreign-object/numeric-path
    fixes; a body-less `<script src>` in a view no longer aborts the view; strict-first script parsing; modal
    view mounting; sub-view local writes and the `view` global; `historyStack`; sibling whitespace.

- 5cdcc84: **Built-in "A new version is available — Reload" prompt** for built apps (ported from console.roxyon.com). The page
  reads its own build stamp from `/js/app.<stamp>.js`, re-checks a fresh `index.html` 15 s after load, every 5 minutes
  and whenever the tab becomes visible, and shows a small bar with Reload when a newer build is deployed. Off under
  `lm serve`. Configure in `Reactor({ updateCheck: ... })`: `false` to turn it off, or
  `{ interval, message, buttonText, url, onUpdate(info) }` (`onUpdate` replaces the bar with your own UI;
  `info = { current, latest, reload() }`). Also exposes `LM_BUILD`, `LM_VERSION` and `lmCheckForUpdate()`.
- 85357cf: V2 design decisions (2026-10-02) and the fixes they exposed.

  **Changed — check your V1 markup when migrating:**

  - **`tpl=` only works on a `:for` loop element** and renders once per row in the row's scope:
    `<li :for="items as item" tpl="row"></li>`. On any other element (`<div tpl="row" :data="rows">`,
    `<lst tpl="list">`) it renders nothing and logs a `[LumenJS]` error saying what to change: move the template's
    `:for` onto the element. **`comp=` is removed** and reports the same way. Templates may still live in
    `src/comps/`.
  - **`:if` and `:for` on the same element apply in the order they are written**:
    `<li :if="show" :for="items as i">` gates the whole loop; `<li :for="items as i" :if="i > 1">` filters each row.
    Previously the last directive won and the other was silently dropped.
  - **`wait()` / `resume()` only pause and resume rendering**; they no longer show or hide the loader. Show it from
    your own logic with `_loader.show()` / `_loader.hide()`.
  - **A bare `stop` attribute stops propagation on every handler**, including `@click` and other `@events`
    (it only worked on some handlers).

  **Fixed:**

  - Without the plugin bundle, a delegated handler fired only for the nearest matching element: a parent's `@click`
    never ran when a clickable child was clicked. It now fires up the tree like jQuery, until `stop` /
    `stopPropagation()` / `return false`.

  Unchanged by decision: each mount of a sub-view keeps its own state; there is no `session` global (use
  `sessionStorage`).

- 41376e2: Much smaller builds and V1-level speed on heavy views. **After upgrading, run `lm update-core` in each project**
  (the compiled view format is now v2; `lm build` / `lm serve` warn if the project's runtime is older, and an old
  runtime refuses a v2 payload with a clear error instead of misbehaving).

  Measured on console.roxyon.com (138 views) against V1 and 2.4.2, logged in, same source:

  - **Bundle**: app.js 7.93 MB -> 2.42 MB (0.44 MB gzipped, smaller than V1's 0.52 MB); plugins 1.42 MB -> 0.62 MB
    (now minified by `lm build`); total JS 9.35 MB -> 3.04 MB. The build no longer ships unused per-expression ASTs,
    ships view `<script>` as source (parsed at mount with a bundled acorn), and omits empty fields from the view data.
  - **Heavy views**: a view script's rewritten code is built once per (script, variables, scope) and cached, instead
    of for every `:for` row, sub-view instance and re-mount; `@scroll*` elements are found from an index built at
    render time instead of reading every attribute of every element on each render pass. advanced/php script time:
    2.4.2 1480 ms -> 565 ms (V1 548 ms); overview 382 ms (V1 556 ms).

- 21343a3: New: **Lumen Copilot** in `lm serve` (dev mode only). Run `lm login` once (opens console.roxyon.com in your
  browser), then a Copilot panel on your dev page can explain the current error or create a view from a description.
  It proposes file changes as a diff and writes them only when you click Apply (Undo restores them); it can only
  write inside your project's `src/`. Each answer is charged to your Roxyon wallet at the price shown with it (new
  accounts start with a $0.50 credit). Nothing from Copilot is ever included in `lm build` output.

  Also: `lm login` now uses the console's OAuth sign-in and stores its session in `~/.roxyon/config.json` (the old
  command looked for a token file nothing wrote).

- df349d8: Production builds load the runtime from jsDelivr and ship only the project (owner decisions D-20261028-10,
  D-20261029-03).

  - `@lmjs/core` now ships the runtime files in `cdn/` (`lm.js`, `lm.full.js`, `integrity.json`), made at publish from the
    CLI's own runtime, so `https://cdn.jsdelivr.net/npm/@lmjs/core@<version>/cdn/lm.js` exists as soon as the version is
    public. The two packages must have the same version (the publish step checks).
  - `lm build` puts `<script src="https://cdn.jsdelivr.net/npm/@lmjs/core@<exact version>/cdn/lm.js" integrity="sha384-…"
crossorigin>` (plus a preconnect) in index.html instead of bundling the runtime into `app.<stamp>.js`. If it does not
    run (blocked, down, wrong hash), the same file loads from `cdn.roxyon.com/lumenjs/<version>/` (same hash), and if
    that does not run either, a same-origin copy in `dist/js/lumenjs/<version>/`, so a CDN problem never breaks a site.
    Only when the project's `src/js/lm.js` is this CLI's own runtime (`lm update-core`); a patched runtime stays in
    app.js. Opt out: `lm build --no-cdn` or `"cdnRuntime": false` in config.json.
  - In apps whose views add up to 48 KB or more (gzipped), views of 8 KB or more (not widgets) become files of their
    own (`js/v/<name>.<hash>.js`), loaded the first time they are opened; index.html preloads the opened page's own file
    at once, in parallel with the runtime; their static sub-views are fetched at idle, and a page's view when the pointer reaches a link to it. A page
    overtaken by a newer navigation while its view loads does not mount. Opt out: `--no-split` / `"splitViews": false`.
  - CSS (`app.<hash>.css`, `styles.<hash>.css`) and the plugins bundle (`plugins.<hash>.js/.css`) are named by their
    content, so a deploy that didn't change them isn't downloaded again (`app.<stamp>.js` keeps its stamp for the update bar).
  - `lm cdn-files [dir]` writes this version's runtime files (`lm.js`, `lm.full.js`), their SRI hashes and the headers
    the CDN must send, for the cdn.roxyon.com upload (the second host).
    Measured on copies (phone, 1.6 Mbps / 150 ms, CPU x4): after a deploy the Magma store downloads 34 KB instead of 363 KB and
    first paints in 0.84 s instead of 2.7 s; roxyon.com 97 vs 296 KB, 1.3 vs 2.4 s; first visits equal or faster.
    Real-Chrome checks `splitCheck` (11 checks: the 3-host order, both CDNs down -> own copy, jsDelivr down -> cdn.roxyon.com;
    the overtaken-navigation and host checks fail without their code). Includes 2.6.4 (scroll to top on a page change).

- 0a5af95: `lm build` writes each site's own robots.txt, sitemap.xml and a crawler page (seo.php + seo.json), unless the project
  ships its own in src/.

  - robots.txt: allow all, plus `Sitemap: <site>/sitemap.xml` when the site's address is known (config.json `domain`/`site`,
    project_info.WebsiteURL, or src/seo.json `site`). Before, every site pointed at lumenjs.com's sitemap.
  - sitemap.xml: the site's top-level pages (partials, copies and backups skipped; `home` = `/`) and seo.json's fixed routes.
    No address = no sitemap (never someone else's).
  - seo.php + seo.json: what search engines and link previews get per route (title, description, image, canonical, Open
    Graph, JSON-LD, links to the pages), item pages filled from Roxyon Base (`"product/:id": {base: {...}, title: "{name}"}`).
    The host sends crawlers to it (Roxyon: the site's "prerender for search engines" option).
    Real-Chrome checks: the files of a real `lm build` and seo.php's output (with PHP 8: LM_CHECKS_PHP).

- 6dd9045: Two events that the guide documents — and that Roxyon's own screens need — never actually worked in V2.

  **`@scroll`, `@scroll-start`, `@scroll-end`, `@scroll-top`/`-bottom`/`-left`/`-right` did nothing.**
  V1 bound them per element in `applyTriggers()`, re-run on every `globalWatch()` pass; that pass was never ported to V2. They
  cannot use the body delegation every other `@` event uses, because a `scroll` event does not bubble. They are now served by
  one capture-phase listener on `document`: it works for elements rendered a second ago, leaves no listeners behind after a
  re-render, and needs nothing called from the render pipeline. `scroll-start` opens a burst (150 ms of quiet before it),
  `scroll-end` closes it 150 ms after the last scroll, and the four edge events are evaluated at that moment. Handlers get the
  usual `(ev, el)`, `el` being the element that scrolled; when the page itself scrolls, `el` is `<html>` and the same
  attributes on `<body>` are honoured too (where V1 sites put them).

  **`@click-toggled` is new.** `tgl`, `t`, `actv`, `actvt` and the nav drawer (`.navTgl`) changed a class with no way for a
  view to hear about the new state except polling it. `@click-toggled` fires once that toggle has been applied, so a handler
  reads the new state directly with `el.hasClass(...)`. It takes the usual `(ev, el)`, and `@before-click-toggled` works
  through the existing before-guard.

  Covered by `packages/core/test/scroll-and-toggled.integration.test.js`.

- a709e1b: globals: persist only the key that changed, at idle time (console freeze)

  The store save used to `JSON.stringify` the WHOLE `globals` object and compare it with `localStorage` on every
  change, on the main thread, coalesced only to the next tick. A real console held 728 KB there (locale, TLDs,
  Subscriptions, countries, sections) while the record being changed was 799 bytes, so a routine wallet tick
  re-serialised all of it — repeatedly — and the tab stopped answering ("page not responding") for tens of seconds.

  Now `_deepReactive` passes the top-level key that owns a change, `_scheduleGlobalsSave` marks only that key dirty,
  and the flush runs when the browser is idle (`requestIdleCallback`, `pagehide`/`visibilitychange` flush before the
  page goes away), serialising just the dirty keys and reusing the cached JSON of the rest. The stored format is
  unchanged: one `globals` JSON blob, same keys in the same order, so reloads and other tabs behave exactly as before.

  Measured on a 433 KB store, 60 small nested writes: before 26.0 MB serialised (544 ms of `JSON.stringify`), after
  2.5 KB (1 ms). `window.__lmGlobalsSave` exposes flushes/keys/bytes/ms/worstMs for the console freeze trap.
  Covered by `packages/core/test/globals-save-incremental.integration.test.js`.

### Patch Changes

- ddc8b13: **Breaking change**: `--with-plugins` (`lm create <name> --with-plugins`,
  the monolithic 18-library + real jQuery bundle) has been removed entirely.
  It was provably redundant with the existing per-project selective plugin
  bundling mechanism — both produced the exact same reactive engine code
  with a different jQuery-compatible layer prepended, just as one combined
  file vs. two.

  If you were using `--with-plugins`, list the exact libraries you actually
  need in your project's own `package.json` `dependencies` instead (the same
  names npm uses — `select2`, `flickity`, `bootstrap-colorpicker`,
  `bootstrap-datetimepicker`, `jquery-ui-dist`, `gsap`, and 12 others — see
  the docs at lumenjs.com for the full list). `lm serve`/`lm build` already
  detect these automatically and bundle real jQuery + exactly what you
  selected — this is not a new feature, it already existed alongside
  `--with-plugins` and is unaffected by this change. A project selecting all
  18 gets the identical result `--with-plugins` used to produce.

  Also included in this release:

  - Fixed a real dev-server race condition: `/js/lumenjs-plugins.js` (the
    selective plugin bundle's own dev-mode endpoint) could return an empty/
    404 response on the very first page load right after any `lm serve`
    restart — the script tag persists in `index.html` across restarts, but
    the bundle behind it is rebuilt fresh in memory every time. The
    dev-server middleware now waits for the in-flight build instead of
    falling through to a 404.
  - `lm create`'s default scaffold now ships a real nav + footer widget
    (using the persistent layout widgets feature from the previous release)
    instead of a single static `home.view`.

- ef9f39b: Fixed a real bundle-ordering bug: a project's `index.js` runs (via a
  synchronous XHR + eval, in dev mode) before the runtime's internal `API`
  object was defined, so any `index.js` code using the legacy `BEA` SDK
  (`bea = new BEA({...})`) crashed with `Cannot read properties of undefined
(reading 'req')`. Found migrating a real V1 project to V2. Fixed by
  reordering the bundle so `index.js` runs after everything it might need.
- b6e9daa: Three real bugs fixed, found testing a fresh `lm create` locally:

  - **HTML entities in view markup (`&nbsp;`, `&amp;`, etc.) now decode
    correctly** instead of rendering as literal text. Affects any static
    text content in `.view` files, most visible when migrating real content
    from a V1 site.
  - **Editing a file under `src/views/widgets/*.view` now hot-reloads
    correctly** while `lm serve` is running, instead of doing nothing.
  - **Nav/footer (or any persistent layout widget) no longer stay empty
    until a hard browser refresh** on a fresh page load — a real race
    between the dev server's WebSocket data and the very first render used
    to permanently mark the widget as "resolved" even when nothing actually
    mounted, so it silently never tried again.

- abaa75f: Fixed a major, long-standing gap: `@click` (and every other `@`-event
  handler) could never actually mutate a reactive variable via an inline
  expression — `@click="isLoggedIn = !isLoggedIn"`, `@click="age++"` did
  nothing on click, with no console error. Only named-function handlers
  (`@click="bump"`) ever worked, since `evalEvAttr()`'s fallback for
  anything else was a completely bare `eval()` with no scope injection. Now
  routes inline expressions through a `with` + Proxy scope evaluator that
  correctly reads and writes through the real reactive system (view,
  subview, widget, and Global var tiers), so a write actually triggers a
  re-render.

  Also added a re-entrancy guard to `updateLXRs()` (`:for` loop rendering):
  on a page with many cascading reactive updates, two overlapping async
  calls for the same loop could interleave and corrupt which DOM node is
  tracked for which array index, silently dropping items from the render.

- 97eaad3: Fixed a real, confirmed bug: a number-based `:for="N"` loop (e.g.
  `<div :for="3">Item {{index}}</div>`, the documented "loop N times"
  pattern) always rendered one fewer item than expected, always missing
  index 0 specifically. `compareArrays()` used `if (!element2)` to check
  whether an array index is "missing" — but for a number-based `:for`,
  item values are the raw numbers themselves (0, 1, 2, ...), and the
  number `0` is falsy, so index 0 was always misclassified as needing
  removal instead of addition. Array-based `:for` loops (objects,
  non-empty strings) were never affected, since real item values there are
  always truthy. Fixed with strict `=== undefined` checks.
- 05fc69a: Fixed a real mustache-rendering bug: a Global var set as a bare nested
  mutation before any view ever renders (the documented
  `Reactor({init(){ globals.Me = "Abdul" }})` pattern) rendered empty on
  first paint, even though the value was already correct. `getVal()` was
  unconditionally writing an explicit `undefined` key into the context
  object passed to `scopedEval()`'s dynamic `Function()` construction,
  which shadowed the real value sitting in the enclosing scope. Also
  hardened `scopedEval()`'s TypeError-retry path, which relied on parsing
  the error message for a context key and never actually worked for real
  V8 error shapes.

  Fixed the dev server's port handling: `EADDRINUSE` used to fall back to
  a random OS-assigned port (`server.listen(0)`), producing a different
  port on practically every file-save-triggered restart since the previous
  process often hasn't released the socket yet. Now it retries the
  configured port for ~3s first, and only falls back to a deterministic
  sequential port (configured port + 1, +2, ...) if it's genuinely
  unavailable. Also fixed a related bug found verifying this: the
  configured port from `config.json` is a string, and arithmetic on it
  without coercion produced invalid ports like `"470011"`.

- 416e87d: Fixed `globals` still not re-rendering on some pages even after the
  previous release's deep-reactivity fix. A real project's `index.js` can
  legitimately reassign `globals` directly (`globals = { _version };`, a
  common version-mismatch reset pattern), not through `setGlobals()` — a
  bare reassignment replaces the deep-reactive-wrapped object with a fresh
  plain one, permanently disconnecting it from the reactive system, since
  wrapping the _value_ can't catch a reassignment of the _identifier_
  itself. `globals` is now an accessor property on `window` instead of a
  plain variable, so any reassignment — from framework code or arbitrary
  real project code — is caught and wrapped automatically.
- dc7e8b9: Fixed `globals` not re-rendering after an ordinary nested mutation
  (`globals.Me = "1234"`, with no `setGlobals()` call). The previous release
  fixed explicit ways of updating `globals` (`setGlobals()`, `touch()`), but
  a bare nested write — the overwhelmingly common real pattern — still
  silently bypassed the reactive system, since `globals` is a plain
  framework-level `var`, never routed through the reactive Proxy except at
  the exact moments `setGlobals()` runs. `globals` is now wrapped in a
  small, dedicated deep-reactive Proxy that catches a nested write at any
  depth and re-syncs into the primary reactive system, triggering the same
  re-render dispatch every other Global var already uses.
- 8e56664: Added `lm update-core` — copies this install's runtime (`src/js/lm.js`,
  `src/css/mobius.css`) into the current project, since neither `lm build`
  nor `lm serve` re-syncs a project's own copy after `@lmjs/cli` is
  updated. Run this after `npm install -g @lmjs/cli@latest` if a project
  starts reporting a missing function that's documented as available.
  `lm purge` still works, as an alias — it no longer fetches from V1's CDN
  (the wrong source for V2), which is what it used to do.
- 97eaad3: Fixed a real performance bug: every re-mount of the same logical subview
  slot (a reactive `view="..."` attribute re-firing) pushed a new entry
  into an internal tracking array without ever removing the old, now-
  orphaned one. Since every Global variable write walks that entire array
  to trigger re-renders, a page with several subviews re-rendering several
  times could accumulate dozens to hundreds of stale entries, turning a
  handful of real writes into hundreds of redundant update calls and
  multi-second render times. Fixed by pruning entries whose own rendered
  DOM is no longer connected to the document during the same walk that
  would have updated them.
- b0235f7: - Added `.offset()` to the jQuery shim — a real V1 scroll-spy crashed
  outright without it.
  - Fixed a real bug where updating `globals` (either by mutating a
    property on it directly, or via the real `setGlobals()` helper) never
    triggered a re-render — any `{{globals.xxx}}` mustache would render
    once, before the data arrived, and stay empty forever even once the
    real data was loaded. `setGlobals()` now actually persists AND
    triggers a re-render; BEA's `Section`/`Locale` classes are routed
    through it instead of mutating `globals` directly.
- 97eaad3: Fixed a real performance bug in `:for` rendering: new items were created
  sequentially, awaiting each one's section creation (which round-trips
  through the CSS worker whenever the section has scoped CSS) before
  starting the next. For N new items that's N sequential round trips, and
  a nested `:for` compounds this multiplicatively (M outer × N inner items
  = M×N sequential round trips instead of one batched pass per level).
  Fixed by creating all new items for a render pass in parallel and then
  inserting them in their original array order — order is preserved even
  when items resolve out of sequence, verified with randomized per-item
  delays.
- 499e466: Fixed the same `globals`-reactivity gap as the previous release, for
  **ordinary subviews** (`view="..."` mounts) — not just persistent layout
  widgets. A subview's own `{{globals.xxx}}` mustache would stay stuck at
  whatever it showed on first mount, for the identical underlying reason
  the widget fix addressed.
- 3951d23: - Added three real V1 global utilities that were missing: `Arr2Obj`,
  `ObjFromArr`, `paramsToObj`.
  - Fixed a real bug where a `:for` loop with a dotted array-source
    expression (e.g. `:for="globals.sections.items"`) could make _every
    other expression_ on the same page throw `Arg string terminates
parameters early`, even ones with nothing to do with the loop.
- a6a593c: Fixed a real bug where a `globals`/Global-var change never reached a
  currently-mounted persistent layout widget's own mustaches (nav, footer,
  etc.) — only the main page view's. A widget's `{{globals.xxx}}` would
  stay stuck at whatever it showed on first mount, even after
  `setGlobals()`/the earlier `touch()` fix correctly updated the main
  view.
- e7625d0: Fixed a severe, framework-wide bug: typing into any plain text input
  cleared the field after every single keystroke, making every form
  unusable. `checkFormInputs()` (wired to a global delegated listener on
  every input/textarea/select) checked whether validation attributes
  (`data-pattern`, `max`, `min-num`, `max-num`) were present using
  `x != ""`, which is `true` for both `undefined` and `null` — the values
  returned for an attribute that doesn't exist at all, which is the case
  for the overwhelming majority of real inputs. The pattern check then
  built `new RegExp(undefined)`, a regex matching only the literal word
  "undefined", so validation always failed and cleared the field. Fixed
  with real truthy checks — validation now only runs when an attribute
  genuinely exists.
- ea34124: Fixed `cookies.removeItem("key")` (no explicit path — the real, common
  call shape) silently never deleting the cookie. `setItem()` always
  defaults a missing path to `"/"` before writing; `removeItem()` didn't,
  so its expiring-cookie write landed on a different cookie scope (the
  current page's own path) than the real cookie, leaving it untouched.
- 7363867: Fixed a severe, real bug: `:if`/`:else-if`/`:for` conditions (and any
  other attribute value) containing an HTML entity like `&lt;` — common in
  real migrated content — were never decoded, unlike a real browser's
  native HTML parser. `age &lt; 18` got parsed by the compiler as two
  separate JS statements (`age & lt;` then `18;`), making the condition
  permanently stuck `true` regardless of the real variable's value, with
  no error anywhere. `fcs.js` now HTML-entity-decodes every attribute
  value at parse time, matching real browser semantics.

  Also fixes the selective-plugin-bundling mechanism (`jquery-ui-dist`,
  etc.) silently never actually taking effect on a real project: the
  lightweight jQuery shim unconditionally overwrote `window.jQuery`/`$`
  even when a real jQuery (from a project's selected plugins) had already
  loaded first — which is the common case, since both this repo's default
  project scaffold and a typical migrated project put the core runtime's
  own `<script>` at the bottom of `<body>`, after the plugins bundle in
  `<head>`. The shim now only installs itself when nothing has already
  claimed those globals as a real jQuery.

- d14bb79: Fixed a severe, framework-wide bug: forms never actually submitted via
  LumenJS's SPA navigation on the default runtime — every plain
  `<form action="...">` and every `o-sub`/`b-sub` form silently fell through
  to a raw native browser submission instead. Root cause was a cluster of
  real bugs: `globalWatch()` (the function that binds forms, lazy images,
  and `@scroll-*` listeners) had a dead unconditional `return;` and, even
  once fixed, nothing in the render pipeline ever called it after a normal
  page navigation; `$.fn.hasAttr` was overwritten with a version that always
  returned `true`; and `$.fn.ajaxForm`/`$.fn.serializeArray`/`$.map` were
  missing entirely. Also fixes the in-page "go back" button pattern (a
  project-level bug unrelated to the framework, but exposed by the same
  investigation), `@scroll`/`@scroll-start`/`@scroll-end`/`@scroll-left`/
  `@scroll-right` event listeners (never attached at all — the selector used
  to find them can't match through native `querySelectorAll`), and adds
  `.innerHeight()`/`.innerWidth()`/`.scrollLeft()`/`.scrollTop()` to the
  lightweight jQuery shim.
- 6ae745a: Implements a real gesture-dispatch mechanism — `tap`/`doubletap`/
  `singletap`/`taphold`/`clickhold`/`tapstart`/`tapend`/`tapmove`/`swipe`
  (+ `swipeleft`/`swiperight`/`swipeup`/`swipedown`/`swipeend`)/`tap2`/
  `tap2hold` — synthesized from real Pointer Events and dispatched as
  real, bubbling CustomEvents, so the existing `lstnrs.js` delegated
  `@`-event bindings for these (already correctly wired, previously dead
  since nothing ever fired the underlying event types) now work.

  Also fixes:

  - `mouseenter`/`mouseleave` never firing when delegated (e.g.
    `@mouse-enter`/`@mouse-leave` on `/guide/events-listeners/mouse-
gestures`) — these are real DOM events that never bubble at all, so a
    body-delegated listener structurally can't see one without
    translating through the bubbling `mouseover`/`mouseout` +
    `relatedTarget` boundary-crossing check real jQuery uses internally.
  - `orientationchange` only ever firing on `window`, never reaching
    `lstnrs.js`'s `document.body`-delegated binding — re-dispatched via a
    real `window`-level listener.
  - `@scroll-start`/`@scroll-end` (and the other `@scroll-*` edge-
    detection events) synthesized via a debounced real-scroll listener,
    installed idempotently per element.
  - A real regression risk from combining two of this session's earlier
    fixes (conditional real-jQuery load + `jquery-ui-dist`): once a real
    jQuery is active, `applyTriggers()`'s own `$("[\@scroll],...")`
    comma-separated-attribute-selector lookup silently matched nothing
    (real jQuery's constructor takes the native `querySelectorAll` fast
    path for anything that looks like valid CSS, which can never see an
    `@`-prefixed redirected attribute). Fixed with a new, `$`-
    implementation-agnostic `_findByAtAttrNames()` helper (raw
    `document.querySelectorAll("*")` + patch-aware `getAttribute`),
    used by both `applyTriggers()`'s scroll binding and the new
    scroll-start/end synthesis installer.

- c8bb3b0: Fixed modals never opening: `$.each()` treated a real `NamedNodeMap`
  (e.g. `el.attributes`, used by the real modal-open click handler) as a
  plain object rather than array-like, and a `NamedNodeMap`'s `.length`
  (and, in some environments, its own methods) are enumerable via
  `for...in` — running the callback with `this` bound to garbage and
  throwing. Also adds `.delay()`/`.queue()`/`.dequeue()` (jQuery's
  per-element effects queue), which the real modal open/close animation
  depended on and never existed in this runtime at all.
- f05f0e6: **Behavior change, matching real V1 behavior**: a mustache (`{{value}}`)
  whose rendered value looks like real HTML markup or a named/numeric
  entity now renders as actual, parsed markup instead of always-escaped
  text — restoring V1's own real heuristic (confirmed against V1's actual
  source), not a blanket unsafe default. A plain-text value (no `<tag>` or
  `&entity;` shape) still renders as safe, escaped text exactly as before.
  This is an explicit, deliberate choice — it reintroduces the same XSS
  surface V1 always had for any mustache whose value can be influenced by
  user input; projects with such content should sanitize it themselves.
- c747b1c: Fixed a severe, framework-wide performance bug: `updateVXRs()` (run on
  every single `renderAll()`/`update()` call, including every `:for`/`:if`
  section's own instance, since sections share their parent view's
  `.views` array reference) unconditionally rebuilt every tracked subview
  from scratch on every render pass, regardless of whether anything
  relevant had changed — confirmed live: a persistent subview on a page
  with several `:for`/`:if` sections was being rebuilt 48-50 times from a
  single page load. Measured real-world impact on a representative guide
  page: load time dropped from ~6.7s to ~1.4s. Also fixes the "subview
  double-mount" pattern (a stale, disconnected duplicate mount element,
  created when a subview's own containing element legitimately re-renders
  once, was being retried forever instead of recognized as permanently
  dead).
- 8d219dc: Fixed `@tap` never actually firing, in any environment — found live-
  verifying this session's new gesture-dispatch mechanism against a real
  guide page. `lstnrs.js`'s own `@tap` binding
  (`$("body").on("tap", "[\@tap]", ...)`) passed the literal string
  `"click touch"` to `processEv()`'s `n` parameter instead of `"tap"` —
  every other gesture binding in the same file passes a name matching its
  own selector's attribute suffix (e.g. `@dbltap` passes `"dbltap"`).
  `processEv()` then checked for a nonexistent `@click touch` attribute
  (note the literal space) and silently returned without ever calling
  `evalEvAttr()` — no error, just nothing happening. The underlying `tap`
  CustomEvent itself (from today's new gesture dispatcher) genuinely fired
  and bubbled correctly; only this one delegated binding's own dispatch
  was broken. A likely copy-paste artifact from the neighboring `@click`
  binding, invisible to the existing test suite since
  `click-events.integration.test.js` only exercises `@click` (which
  correctly passes `n="click"`) and `gesture-dispatch.integration.test.js`
  only tests the raw CustomEvent mechanism via directly-bound listeners,
  never lstnrs.js's actual `@tap` delegated binding end-to-end.
- 9debee5: Implemented `watch` — V1's documented global object for variable-change
  callbacks (`watch = { myVar: function(){...} }`) — which was declared but
  never actually consulted anywhere, so it silently never fired for any
  project. `_dispatchVarsUpdate()`, the single dispatch point every tracked
  variable write (View, Global, Widgets, subviews) passes through exactly
  once, now calls `watch[varName]()` when a matching callback is registered.
- df58129: Fixed `@modal-beforeclose` never firing for the parameterized-call form
  (`@modal-beforeclose="myVeto()"`) — the normal convention used by every
  other `@`-attribute in this codebase. The old hand-rolled handler only
  checked `typeof window[_bv] === "function"` against the RAW attribute
  value (including any `(...)`), so it only ever worked for a bare
  function name (`@modal-beforeclose="myVeto"`) and had no `else` branch
  at all for the parameterized form — the modal just closed unconditionally,
  no error, no veto. Rewritten to use `evalEvAttr()`, the real, established
  handler-resolution mechanism every other `@`-attribute already uses.
  Found via a systematic V1-vs-V2 parity audit.
- edb856f: Ported V1's real `View.onAfterMount()` lifecycle hook — fires once the
  main view's HTML is actually mounted into `[body]`, per real navigation,
  if the developer defined it. Distinct from `appSettings.tick()` (already
  ported, fires after every re-render anywhere, not just a top-level
  navigation) and from `@after-render` (an element-level hook). Found via
  a systematic V1-vs-V2 feature-parity audit (a full line-by-line read of
  V1's real source, cross-checked against V2's current source) rather than
  a user bug report — confirmed genuinely absent, unlike two other items
  flagged "missing" by the same audit (`wait()`/`resume()` and the
  `##`/`#elseif#` legacy conditional syntax) which turned out to already
  be ported in `vendor/reconnecting-websocket.js`, just missed by a grep
  that only searched `packages/core/src/`.
- 8cab8cf: Finalization pass against the V1→V2 parity map: one real crash fixed, one
  real dev-server gap fixed, one V1 behaviour replicated, and the remaining
  untested items verified.

  - **Optional plugin auto-init no longer aborts the whole pass.** Every
    declarative plugin attribute `renderPlugins()` handles — `[numeric]`,
    `[integer]`, `[decimal]`, `[sl]`, `[slct]`, `[tags]`, `[sort]`, `[drag]`,
    `[drop]`, `[color]`, `[crslf]`, `[crsl]`, `[pinnable]`, and `loadPics()`'s
    `[lazy]` — called its library directly with no guard (only the `CKEDITOR`
    block had one). A V1 project can legitimately carry the attribute while the
    library isn't bundled, because the CLI's `detectUsedPlugins()` only scans
    static project files, so markup arriving at runtime (BaaS content through a
    raw-HTML mustache) is invisible to it. Unguarded, the first such call threw
    and killed the rest of the pass: confirmed live that one `[numeric]` input
    stopped the `[pattern]` → `data-pattern` transfer that `checkFormInputs()`
    depends on, silently breaking form validation. All 16 call sites now guard
    the same way `autoInitPlugins()` already did.
  - **`gettpl` had no server handler.** The client emits `gettpl` for a template
    missing from the embedded payload exactly as it emits `getview` for a view,
    but the dev server only answered `getfiles`/`getlayout`/`getview`/`request`
    — so the round trip returned an empty payload and the template silently
    never rendered. Verified over a real WebSocket: empty before, real
    `{hst, reactiveVars}` after.
  - **V1's per-element swipe thresholds.** `data-xthreshold`/`data-ythreshold`
    are now honoured, with V1's parent-takes-precedence rule. Two further
    mismatches found reading V1's real `ttsh.js` and fixed at the same time:
    the defaults are 50px _per axis_ (V2 used a single combined 30px, so 30–49px
    drags fired swipes V1 would have ignored), and direction now follows V1's
    own up/right/down/left precedence instead of V2's dominant-axis choice.
  - **AudioContext unlock** was a byte-identical port of V1 including V1's bare
    `new AudioContext()`. Since that handler runs on every click, any environment
    without the unprefixed constructor threw on every click; now guarded, with
    the `webkitAudioContext` fallback V1 never had.

  Verified with no code change needed: `data-into`/`data-empty` message text,
  ordinary subview hot-reload (live, 500ms, zero page navigations), and
  `popups['react-modals']` (confirmed vestigial in V1 itself — declared once and
  never read anywhere, ported verbatim).

- 1a8a16b: The CLI's publish build no longer re-prints the prebuilt `packages/core`
  runtime it seeds new projects with.

  `build/build.js` strips comments from every `.js` under `bin/`+`lib/`, and its
  own header always stated that `lib/files/libs/` — the cached `packages/core`
  bundles — was copied byte-for-byte. It wasn't: `copyTree()` matched every
  `.js`, so `lm.js` went through `esbuild.transformSync` as well. Re-printing an
  already-built bundle triggers esbuild's collision-avoidance renaming even with
  `minifyIdentifiers: false`, so the published `lm.js` had `toArray(x2)` where
  core's dist has `toArray(x)`, 872 renamed identifiers against core's 346,
  core's own provenance header stripped, and roughly 4KB _added_ rather than
  removed.

  That is the "published bundle has renamed variables our build scripts
  explicitly disable" discrepancy recorded as unexplained on 2026-09-21, now
  traced and closed. The runtime shipped to new projects is byte-identical to
  the `packages/core/dist/lumenjs-core.js` that the test suite actually runs
  against. This package's own `lib/` source is still comment-stripped exactly as
  before.

- 82af4bc: V1 parity fixes found migrating console.roxyon.com (side-by-side pixel diff of the same source on V1 and V2).

  - **`[sl]` selects are visible again** (and colorpicker / datetimepicker fields): plugins were initialised before
    the element was attached, so Select2 hid the `<select>` but could never insert its container. Initialisation now
    waits until the element is in the document.
  - **Modals use V1's exact markup** (`<popup>` > `div[pop-c]` > `flx[pop-h]` …, close icon `mdi:close` via
    `modal-icon`, no default padding class). V2's tag-based shell activated site CSS that V1 never matched, changing
    every modal's width, position and header.
  - **A raw-HTML mustache renders once** even when a nested view is driven by more than one engine (console's quota
    donuts were drawn twice).
  - **Plugin CSS loads before the project's own stylesheets**, in both `lm build` and `lm serve`, so site styling of
    Select2 and friends wins as in V1.

- ce8bd22: **Production output is precompiled.** `lm build` now ships every view `<script>` already rewritten for V2's reactivity
  (the rewrite the browser used to run on every mount), and cuts the compiler (acorn, astring, walk.js, ~175 KB) out
  of the runtime it ships. Mounting a view only fills in its scope path. `lm serve` is unchanged. The compiled view
  format is now v3: **run `lm update-core` after upgrading** (an older runtime reports the mismatch instead of
  rendering).

  console.roxyon.com, logged in, same source as V1: app.js 2.11 MB (V1 2.16 MB), total JS 2.72 MB (2.4.2: 9.35 MB);
  script time at or below V1 on dashboard, overview and advanced/php; pixel-identical on 44 routes and 23 modals.

- c06f1f2: **`@click` (and every `@event`) on an Iconify icon works again.** On 2.5.1 a
  `<span class="iconify" data-icon="…" @click="fn">` did nothing when clicked.
  Iconify swaps the span for a new `<svg>`, and the handler was lost on the way, both
  for icons written in a view template and for icons inserted as an HTML string.
  V1 kept it. The same fix makes `el.setAttribute('@click', …)` work on elements
  built by script (on 2.5.1 it was silently discarded).

  - `setAttribute('@…')` creates `el.events` on first write instead of throwing into
    an empty `catch`.
  - `getAttribute('@…')` falls back to the real attribute when `el.events` doesn't have
    the key, and `removeAttribute('@…')` clears both.
  - When Iconify replaces an element with its `<svg>`, the element's `@`-events are
    carried over. This only applies to Iconify's own `<svg>`, never to other
    replacements.

  Found on console.roxyon.com (registrar-lock toggle, DNS copy icons, delete icons).
  V1 and V2 now match on all five cases in `tools/migration-check/v1v2-probe.js`
  (template icon, string icon, each clicked on the `<svg>` and on its `<path>`, plus a
  script-made span). Regression test: `packages/core/test/iconify-swap-events.integration.test.js`.
  Run `lm update-core` to pick it up.

- 9396cde: **AI coding agents now know a project is LumenJS.** `lm create` writes an `AGENTS.md` and a `CLAUDE.md`
  (which imports `AGENTS.md`) into every new project. They point Claude Code, Cursor, Codex and similar tools at
  https://lumenjs.com/llms.txt and list the rules most often got wrong. `lm update-core` adds both files to
  existing projects, and never overwrites a copy the developer already has.

  **`lm build` stops when the project's runtime is too old.** Before, a project whose `src/js/lm.js` predated the
  CLI's view format only got a yellow warning, and the build shipped a site that could not render. Now the build
  exits with an error and asks for `lm update-core`. `lm serve` still only warns.

  Both package READMEs now link the plain-text reference for AI agents. The runtime itself is unchanged.

- cf19cbf: **A row's index in a filtered loop is the item's real array index again, as in V1.** With `:for` + `:if`, or
  `:for-if`, V2 numbered only the rows it showed: in `<li :for="todos as t; i" :if="!t.done" @click="toggle(i)">`
  the second visible row got `i = 1` even when it was `todos[2]`, so `todos[i]` changed a different item than the one
  clicked. `:for-offset` rows are numbered from the offset too (`:for-offset="10"` starts at 10), which is what V1
  did. Unfiltered loops are unchanged.

  The CLI's view parser moved to its own file (`lib/hst.js`); build output is byte-identical. `node
build/browser-compiler.js` bundles it for the browser, which powers the lumenjs.com playground.

- cd8ef81: **Loop variables now save their changes.** In `<li :for="todos as t; i" @click="t.done = !t.done">`, `t` is a
  copy of the item, so the click changed only the copy and nothing happened (V1 behaved the same). The change is now
  written into `todos[i]`, and everything that reads `todos` updates. This also covers `@click="toggle(t)"`, a bare
  `:for="todos"` with `@click="done = !done"`, a primitive alias (`n = n + '!'`), and nested loops. Only the
  properties that changed are written, so Dates and other non-JSON values in an item are kept. When the list isn't a
  variable (`:for="todos.filter(...) as t"`), nothing is saved and a dev-mode warning explains why.

  **`#fragments` in URLs work.** `/guide#install` used to look for a page called `guide#install`. The fragment is
  no longer part of the route: the page renders and then scrolls to `#install`. A link to `#section` on the current
  page, or Back to it, scrolls without re-rendering the page, and `View.params` no longer includes the fragment.

  **`@after-render` on a plain element works with the page's own functions.** It fired while the element was being
  created, before the view's `<script>` had defined the function, so `@after-render="setup"` was skipped. It now
  fires once the element is in the page and the function exists.

  **The runtime starts where storage is blocked** (sandboxed iframes, embeds, some privacy settings). Reading
  `localStorage` threw and stopped the whole app; storage now falls back to memory for that page load.

  **A loop variable named `n`, `arg1`, `arg2` or `arg3`** is no longer hidden inside handlers by the handler's
  internal arguments of the same names.

- 2759f1c: A tap on a touch screen runs `@click` once. The built-in `$` (used when a project has no plugins) mapped the
  `touch` event name to `touchstart`, so every `"click touch"` handler (`@click`, links, `[t]` toggles, `.navTgl`,
  `[modal]`, ...) ran on touchstart and again on the click the browser sends after it. `touch` is no longer mapped,
  matching V1 under jQuery, where it never fired natively.
- a15de5c: Leaving a page while one of its sub-views is still mounting no longer runs that sub-view's script against the
  next page. A sub-view with a `<style scoped>` waits for the CSS worker; if the route changed in that window, the
  old sub-view still mounted and its script, which reads `_vt.View.views[i].vars`, threw "Cannot read properties of
  undefined (reading 'vars')", reported under the new view's name. Seen on console.roxyon.com on every sign-in (the
  OTP verify navigates to `/` while `/auth`'s sub-view is mounting). `renderView()` now skips the mount when the
  sub-view's scope path no longer points at its element. Real-Chrome check added to `tools/chrome-checks`.
- d764e3b: A new project builds out of the box. `lm build` no longer fails with "HTTP 401 ... Try again later" when
  `config.json` still has the placeholder Roxyon BaaS keys (or none): it builds a static production site, says how
  to add the backend keys, and marks the bundle `_lmStatic` so the runtime runs in production mode (no dev
  `/index.js` fetch, no local live-reload socket). Keys the BaaS rejects still fail the build, now with a message
  that names the keys.
- 4d9c5af: A page whose render was overtaken by a newer navigation no longer mounts, and its sub-views no longer run their
  scripts against the new page. Fixes `script error in "<new view>": reading 'vars'` on console.roxyon.com sign-in,
  which 2.5.7 missed (the sub-view's render started after the new page had taken over).
- d4252b6: Fix: the "A new version is available — Reload" bar could keep coming back after Reload. When the server's
  ETag/Last-Modified for index.html didn't change (files deployed with a fixed 1970 mtime and a same-size index.html),
  the browser's revalidation got 304 and reloaded the cached old page; only Ctrl+Shift+R helped. Reload now fetches the
  page with `cache: 'reload'` (always from the network, overwriting the cached copy) before reloading, capped at 4 s.
  Real-Chrome check: `tools/chrome-checks/update-reload.mjs`. Also ships `lm create` without a name printing usage.
- 3f121a0: Fix: the "A new version is available — Reload" bar now also appears when a deploy changes the page's own scripts or
  styles without a new `app.<stamp>.js` (e.g. a side file shipped as `core.js?v=6` instead of `?v=5`), or bumps an
  optional `<meta name="lm-build" content="…">` (for deploys of files index.html doesn't name). The first check after load
  records the page's asset signature; a later difference shows the bar. Real-Chrome check `tools/chrome-checks/update-reload.mjs`
  (case B fails on 2.6.1, passes now).
- 15c4742: Fix: a handler that sets many vars while an `:if` section is being shown rendered that section (and every section
  inside it) once per var, because the section is attached only after its render resolves and each var change in the
  meantime started another full render. Sections hidden again kept re-rendering in the background. On a real store
  (Magma, 2026-10-28) one storefront click took 20 s on the main thread ("page unresponsive"); with this fix it takes
  0.4 s, and page load long tasks went from 2.6 s to 0.26 s. The render already on its way is reused, changes made meanwhile
  are applied once it is in the page, and a section hidden while it was rendering stays out of the page.
  Real-Chrome check `tabsCheck` in `tools/chrome-checks/run.js` (fails on 2.6.2: 9 renders, 225 for a hidden pane; passes now: 1).
- 9f50792: A page change now starts at the top of the page (`st(0)`), so people feel they are on a new page: `pushURL('/x')`, a link
  to another route, and Back/Forward between routes. A `#fragment` still scrolls to its target, and the first load and a
  re-render of the same route keep their scroll position. Before, the new page opened wherever the old one was scrolled to.
  Real-Chrome check "a page change scrolls to the top" in `tools/chrome-checks/run.js` (fails on 2.6.3 at 2395 px).
- 305da79: Fixed the "A new version is available — Reload" bar never appearing on 2.8.0 sites. 2.8.0 loads the runtime from the
  CDN before `<script src="/js/app.<stamp>.js">` is parsed, so the stamp read once at load gave `LM_BUILD = 0` and the
  scheduler's early `if (!LM_BUILD) return` switched the check off entirely. The stamp is now read lazily
  (`lmBuildStamp()`, cached once found; `LM_BUILD` / `LM_VERSION` are set on the first successful read), the scheduler
  starts on `DOMContentLoaded`/`load` and retries a few ticks while the app script is still missing (then stops quietly on
  `lm serve`, which has no stamp). `updateCheck.firstCheckMs` shortens the first check for tests. Both load orders — the
  2.8.0 CDN order and the old bundled order — are covered by `packages/core/test/update-check.integration.test.js`,
  including a check that the bar appears with no manual call.
- ae22e1a: Fixed plugin bundling for vendor files that are really ES modules: a `plugins.*.js` built on 2.8.1 could contain a bare
  `import … from "jquery"`, a SyntaxError in a classic script that stopped every plugin in the file (Iconify icons blank,
  select2/flickity/jQuery UI absent). Such a piece now goes through esbuild on its own (CJS), and the bundle assembly
  refuses to emit any output with a top-level `import`/`export`, with a test that builds a real ESM piece and asserts it.
- 7ce81de: Fixed a stack overflow on every phone rotation: the runtime re-fires `orientationchange` on `document.body` so
  `@orientationchange` handlers can hear it, and that bubbling event reached the same `window` listener again, which fired
  it again until "Maximum call stack size exceeded". The listener now reacts only to the browser's own window event (and
  never re-enters). Checked in real Chrome: 2.8.4 fired 42 times and overflowed; 2.8.5 fires once.
- 4906721: Every built page now names the framework and the exact release that built it, in its own HTML:
  `<meta name="generator" content="LumenJS 2.8.6">`. It is written into `<head>` at build time from the CLI's own
  version, so a page's LumenJS release can be read from the page itself (audits, support, bug reports) instead of
  guessing from asset names. A page that already declares its own `generator` is left untouched.
- e967175: The `AGENTS.md` that `lm create` writes into every project is now the real guide an AI agent needs, not 40
  lines: the four roots (layout / widgets / view / globals), `nodes[]` routing and `/c/<id>`-style URLs, links
  and `pushURL`, sub-views with `@init`, layouts and their regions, widget regions and `has<Region>`, the
  built-in sign-in gate (`requireAuth` + `authView`, and re-navigating to `location.pathname` after sign-in),
  `n0`-`n9` active links, the full directive table, the Reactor options, and what is gone in V2 (`bind=`,
  `comp=`, `:data=`, `session`, `data-into`). Every feature listed exists in `@lmjs/core` 2.8.6, read from its
  source. `lm update-core` adds the same file to an existing project.
- d0c4197: AGENTS.md (the file `lm create` writes into a project and `lm update-core` adds to an existing one) now states
  how an `@event` handler is actually called: a bare name passes `(ev, el, …extra)`, `save()` passes nothing,
  `save(el)` passes `el` alone, plus the extra argument each event carries (`files`/`file` for the uploader, `ui`
  for drag and sort, `data` for `@sl-select`, `modal` for the modal events, `vrs` for `@init`). It also documents
  `{{ }}` as a JavaScript expression — ternary, function call, `.filter(i => i.on).length` — that re-renders on
  the names inside it.
- d34d412: Old pages are freed after navigation; the runtime sites load carries every 2.9/2.10 core fix

  **Leak (tabs slowed and froze after a while).** The `@`-event index (`_lmAtIndex`) held every indexed element strongly
  and pruned only past 5000 entries per name. Each element points at its view's engine (`_ownerRe`), so every page
  change left the whole old view alive: about 1,400 DOM nodes per chat switch on roxyon-ui, about 800 per page on
  lumenjs.com, never collected (300 switches: 415k nodes, heap 4 -> 52 MB; lumenjs.com clicks reached 1.2 s). The index
  now holds `WeakRef`s (plus a `WeakMap` so an element is indexed once per name); a persistent widget's detached DOM is
  still reachable through the widget, so it stays indexed. After 30 page changes the detached DOM went from ~12,000 nodes
  to ~100.

  **Seed drift.** The runtime a site loads is the CLI seed `packages/cli/lib/files/libs/lm.js`, which had drifted from the
  built core again: the 2.9/2.10 fixes for layout slots, widget route moustaches and sub-view `@init` never reached
  sites. The seed is now the built `dist/lumenjs-core.js` byte for byte, and `runtime-seed.integration.test.js` fails
  whenever they differ.

- 96aace6: `lm update-core` works in --serverless projects and fails loudly when it cannot

  A --serverless project keeps `config.json` out of git, so on every build server `lm update-core` printed "This doesn't
  look like a LumenJS project", exited 0 and changed nothing. Build scripts that ran it carried on and bundled the old
  `src/js/lm.js` while the page's generator tag named the new release (roxyon-ai-ui and roxyon.ai said 2.10.2 and ran a
  runtime without the 2.10 fixes). Now a folder with `src/index.html` or `src/js/lm.js` is a project, the runtime is
  compared byte for byte (it used to skip one of the same size), a missing `src/css/` no longer crashes it, and a refusal
  exits 1. Covered by `packages/cli/test/update-core-serverless.test.js`.

- 9254aa0: globals: a bare `globals = {...}` reassignment no longer blocks the main thread (Chrome "Page Unresponsive")

  Root cause of the freeze reported on console.roxyon.com and on pages built with LumenJS 2.10.x, in
  `packages/core/vendor/reconnecting-websocket.js`:

  1. `window.globals` is an accessor property (added 2026-09-21 so a bare reassignment is still reactive). Its setter
     called `_deepReactive(v, _onGlobalsDeepChange)` and then `_onGlobalsDeepChange()`, which writes
     `_vt.Global.vars.globals`; `_dispatchVarsUpdate()` mirrors every Global var back onto `window[varName]`, so for
     `"globals"` it re-entered the setter. The only guard was `v === _globalsBackingValue`, which catches the echo when
     it carries the same object and misses it when the mirror carries a different (equivalent) store — that second pass
     installed a second backing value and fired a second dirty pass per assignment.
  2. `_onGlobalsDeepChange()` calls `_markGlobalsDirty(undefined)` on a reassignment, which set `_globalsAllDirty`, so
     the very next `_flushGlobals()` `JSON.stringify`'d EVERY top-level key of the store and read+wrote the whole
     `localStorage` blob in one synchronous task — 728 KB on console.roxyon.com. Reassignments arriving back to back
     (sign-out, `setGlobals`, view code, the Global mirror) therefore produced a series of 10-100 ms+ main-thread tasks
     with no idle gap, which Chrome reports as "Page Unresponsive".

  Fix (no API or behaviour change for client sites): the setter is non-reentrant (`_globalsAssigning` drops the mirror
  echo), and a whole-store reassignment now queues a rebuild of the per-key JSON cache that `_flushGlobals()` performs in
  ~6 ms idle slices instead of in a single task. The stored format is byte-identical (one `globals` JSON blob, same keys
  in the same order), the incremental per-key path is unchanged, and `pagehide` / `visibilitychange` force the rebuild to
  finish before the page goes away, so nothing is lost on unload. `window.__lmGlobalsSave` still exposes
  flushes/keys/bytes/ms/worstMs for the freeze trap.

- Updated dependencies [fff64da]
- Updated dependencies [ddc8b13]
- Updated dependencies [ef9f39b]
- Updated dependencies [b6e9daa]
- Updated dependencies [abaa75f]
- Updated dependencies [97eaad3]
- Updated dependencies [05fc69a]
- Updated dependencies [416e87d]
- Updated dependencies [dc7e8b9]
- Updated dependencies [97eaad3]
- Updated dependencies [b0235f7]
- Updated dependencies [97eaad3]
- Updated dependencies [499e466]
- Updated dependencies [3951d23]
- Updated dependencies [a6a593c]
- Updated dependencies [e7625d0]
- Updated dependencies [ea34124]
- Updated dependencies [7363867]
- Updated dependencies [d14bb79]
- Updated dependencies [6ae745a]
- Updated dependencies [c8bb3b0]
- Updated dependencies [f05f0e6]
- Updated dependencies [c747b1c]
- Updated dependencies [8d219dc]
- Updated dependencies [9debee5]
- Updated dependencies [df58129]
- Updated dependencies [edb856f]
- Updated dependencies [3351410]
- Updated dependencies [8cab8cf]
- Updated dependencies [1a8a16b]
- Updated dependencies [bf524b6]
- Updated dependencies [5cdcc84]
- Updated dependencies [85357cf]
- Updated dependencies [41376e2]
- Updated dependencies [82af4bc]
- Updated dependencies [ce8bd22]
- Updated dependencies [c06f1f2]
- Updated dependencies [9396cde]
- Updated dependencies [cf19cbf]
- Updated dependencies [cd8ef81]
- Updated dependencies [2759f1c]
- Updated dependencies [a15de5c]
- Updated dependencies [d764e3b]
- Updated dependencies [4d9c5af]
- Updated dependencies [21343a3]
- Updated dependencies [d4252b6]
- Updated dependencies [3f121a0]
- Updated dependencies [df349d8]
- Updated dependencies [15c4742]
- Updated dependencies [9f50792]
- Updated dependencies [305da79]
- Updated dependencies [ae22e1a]
- Updated dependencies [7ce81de]
- Updated dependencies [4906721]
- Updated dependencies [6dd9045]
- Updated dependencies [5ba25e3]
- Updated dependencies [c610037]
- Updated dependencies [57777a0]
- Updated dependencies [f93af44]
- Updated dependencies [9eaf29e]
- Updated dependencies [cd9bfe8]
- Updated dependencies [b7651dc]
- Updated dependencies [a709e1b]
- Updated dependencies [d34d412]
- Updated dependencies [96aace6]
- Updated dependencies [9254aa0]
  - @lmjs/core@2.11.0
