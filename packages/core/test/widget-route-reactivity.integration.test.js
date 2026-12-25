// Integration test: a route change must reach a persistent widget's moustaches.
//
// 2026-12-02 (owner, found while testing routing): `{{ nodes[0] }}` inside a nav widget stayed on the page it was
// FIRST mounted on. A persistent widget is deliberately never re-rendered on navigation (that is the whole point
// of the feature), and `nodes` is a plain variable reassigned by getURLNodes() — it is not a proxied reactive
// var — so no reactive dispatch ever reached the widget. A view hides the same gap because the whole page is
// re-rendered on every navigation; a widget is not.
//
// The nav widget HST here is the real fcs.js parser output already used by widgets.integration.test.js, with one
// element appended: that fixture's own `{{count}}` text node cloned and re-pointed at `nodes[0]` — the exact node
// shape the parser emits for a moustache. Nothing else is synthetic.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const bundleSrc = fs.readFileSync(path.join(__dirname, '../dist/lumenjs-core.js'), 'utf8');
const views = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/widgets.views.hst.json'), 'utf8'));
const layouts = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/widgets.layouts.hst.json'), 'utf8'));

const NAV_KEY = Buffer.from('src/views/widgets/nav.view').toString('base64');

function findById(nodes, id) {
    for (const n of nodes || []) {
        if (n.attrs && n.attrs.id === id) return n;
        const hit = findById(n.children, id);
        if (hit) return hit;
    }
    return null;
}

(function addRouteMoustache() {
    const navHst = views[NAV_KEY].hst;
    const countEl = findById(navHst, 'e2e-nav-count');
    const routeEl = JSON.parse(JSON.stringify(countEl));
    routeEl.attrs.id = 'e2e-nav-route';
    const tx = routeEl.children[0];
    tx.content = '{{ nodes[0] }}';
    // start/end are offsets into the new content, not the fixture's own `{{count}}` span: take them from the string itself.
    tx.mss = [Object.assign({}, tx.mss[0], { mus: 'nodes[0]', rvs: ['nodes'], start: 0, end: tx.content.length, jst: null })];
    findById(navHst, 'e2e-nav').children.push(routeEl);
})();

const dom = new JSDOM(
    `<!doctype html><body><div app></div><script>${bundleSrc}</script></body>`,
    {
        url: 'http://127.0.0.1:19999/',
        runScripts: 'dangerously',
        beforeParse(window) {
            window.URL.createObjectURL = () => 'blob:test';
            window.Worker = function () { this.postMessage = () => { }; this.addEventListener = () => { }; this.terminate = () => { }; };
            window.AudioContext = function () { this.state = 'running'; this.resume = () => Promise.resolve(); };
        }
    }
);
const win = dom.window;

const mainScript = `
window.__results = [];
function check(name, cond, detail) { window.__results.push({ name: name, cond: !!cond, detail: detail }); }

_vcD = { hstFormatVersion: 1, views: ${JSON.stringify(views)}, layouts: ${JSON.stringify(layouts)} };
_csswrk.isStarted = function () { return true; };

// defaultView points at a name with no fixture: the bundle's own automatic boot navigation then stays parked
// in its harmless retry loop and never touches the DOM, exactly as in widgets.integration.test.js.
appSettings = { App: "[app]", defaultView: "__no_such_view_for_test_harness__" };

function navRouteText() {
    var el = document.getElementById("e2e-nav-route");
    return el ? el.textContent.trim() : null;
}

function run() {
    // What goToNode() does on a real navigation: nodes is reassigned, then renderView(nodes[0]) runs.
    nodes = ["home"];
    return renderView("home", false, {})
        .then(function () {
            check("the nav widget renders the route moustache on first mount", navRouteText() === "home", navRouteText());
            window.__navRoot = document.getElementById("e2e-nav");
            document.getElementById("e2e-nav-bump").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
            return new Promise(function (resolve) { setTimeout(resolve, 200); });
        })
        .then(function () {
            check("widget state is live before navigating (count 0 -> 1)", document.getElementById("e2e-nav-count").textContent.trim() === "1", document.getElementById("e2e-nav-count").textContent);
            nodes = ["page2"];
            return renderView("page2", false, {});
        })
        .then(function () {
            check("REGRESSION (2026-12-02): a route change re-renders the widget moustache (nodes[0] = page2)", navRouteText() === "page2", navRouteText());
            check("the widget root itself was NOT re-rendered (same DOM node survives)", document.getElementById("e2e-nav") === window.__navRoot);
            check("the widget's own state still survives the navigation (count: 1)", document.getElementById("e2e-nav-count").textContent.trim() === "1", document.getElementById("e2e-nav-count").textContent);
            window.__done = true;
        });
}

try {
    run().catch(function (e) {
        window.__results.push({ name: "test script ran to completion", cond: false, detail: e.message + "\\n" + e.stack });
        window.__done = true;
    });
} catch (e) {
    window.__results.push({ name: "test script ran to completion (sync)", cond: false, detail: e.message + "\\n" + e.stack });
    window.__done = true;
}
`;

setTimeout(() => {
    const script = win.document.createElement('script');
    script.textContent = mainScript;
    win.document.body.appendChild(script);

    const deadline = Date.now() + 20000;
    (function poll() {
        if (win.__done || Date.now() > deadline) {
            let pass = 0, fail = 0;
            for (const r of (win.__results || [])) {
                if (r.cond) { pass++; console.log('PASS  ' + r.name); }
                else { fail++; console.log('FAIL  ' + r.name + (r.detail ? ' — ' + r.detail : '')); }
            }
            console.log(`\n${pass} passed, ${fail} failed`);
            process.exit(fail === 0 ? 0 : 1);
        } else {
            setTimeout(poll, 50);
        }
    })();
}, 300);
