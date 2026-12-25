// Integration test: the @scroll family and @click-toggled (2026-12-01).
//
// Why these exist now: V1 bound @scroll/@scroll-start/@scroll-end/@scroll-*/
// per element inside applyTriggers(), which re-ran on every globalWatch()
// pass. V2 never ported that pass — a `scroll` event does not bubble, so the
// body-delegated shape every other @ event uses could never reach them, and
// the attributes silently did nothing (dom-shim.js's own `[\@scroll],...`
// selector handling was written for a binding that was never called).
// `@click-toggled` did not exist at all: `tgl`/`t`/`actv`/`actvt` and the nav
// drawer changed a class with no way for a view to hear about the new state.
//
// No view/hst fixture needed: handlers resolve through the plain-name path of
// evalEvAttr() (`window[fn]`), which is all a bare `@scroll="onScroll"` is.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const bundleSrc = fs.readFileSync(path.join(__dirname, '../dist/lumenjs-core.js'), 'utf8');

const dom = new JSDOM(
    `<!doctype html><body><script>${bundleSrc}</script></body>`,
    {
        url: 'http://127.0.0.1:3000/',
        runScripts: 'dangerously',
        beforeParse(window) {
            window.URL.createObjectURL = () => 'blob:test';
            window.Worker = function () { this.postMessage = () => { }; this.addEventListener = () => { }; this.terminate = () => { }; };
            window.AudioContext = function () { this.state = 'running'; this.resume = () => Promise.resolve(); };
        }
    }
);
const win = dom.window;
const doc = win.document;

const results = [];
function check(name, cond, detail) {
    results.push({ name, cond: !!cond, detail });
}

win.eval(`
window.__calls = {};
function mark(n, ev, el) {
    window.__calls[n] = (window.__calls[n] || 0) + 1;
    window.__calls['cType:' + n] = ev && ev.cType;
    window.__calls['id:' + n] = el && el[0] && (el[0].id || el[0].tagName);
}
function onScroll(ev, el) { mark('scroll', ev, el); }
function onScrollStart(ev, el) { mark('scroll-start', ev, el); }
function onScrollEnd(ev, el) { mark('scroll-end', ev, el); }
function onScrollTop(ev, el) { mark('scroll-top', ev, el); }
function onScrollBottom(ev, el) { mark('scroll-bottom', ev, el); }
function onToggled(ev, el) {
    mark('click-toggled', ev, el);
    window.__calls.toggledClass = el.hasClass('toggled');
    window.__calls.drawerActive = document.getElementById('drawer').classList.contains('active');
}
`);

// The attributes are written through the runtime's patched setAttribute, the
// same path a rendered view takes (el.events[name], not the real store).
const scroller = doc.createElement('div');
scroller.id = 'scroller';
scroller.setAttribute('@scroll', 'onScroll');
scroller.setAttribute('@scroll-start', 'onScrollStart');
scroller.setAttribute('@scroll-end', 'onScrollEnd');
scroller.setAttribute('@scroll-top', 'onScrollTop');
scroller.setAttribute('@scroll-bottom', 'onScrollBottom');
doc.body.appendChild(scroller);

const plain = doc.createElement('div');
plain.id = 'plain';
doc.body.appendChild(plain);

const drawer = doc.createElement('div');
drawer.id = 'drawer';
doc.body.appendChild(drawer);

const tgl = doc.createElement('button');
tgl.id = 'tgl';
tgl.setAttribute('t', '#drawer');
tgl.setAttribute('@click-toggled', 'onToggled');
tgl.textContent = 'menu';
doc.body.appendChild(tgl);

// A scroll event never bubbles: the capture-phase listener on document has to
// catch it, and an element with no @scroll attribute must cost nothing.
scroller.dispatchEvent(new win.Event('scroll'));
plain.dispatchEvent(new win.Event('scroll'));

const calls = win.__calls;
check('@scroll fires once for one scroll event', calls.scroll === 1, `scroll=${calls.scroll}`);
check('@scroll-start fires at the beginning of a burst', calls['scroll-start'] === 1, `scroll-start=${calls['scroll-start']}`);
check('@scroll gets the element that scrolled', calls['id:scroll'] === 'scroller', `id=${calls['id:scroll']}`);
check('ev.cType names the event', calls['cType:scroll'] === 'scroll', `cType=${calls['cType:scroll']}`);
check('an element with no @scroll attribute stays silent', calls.scroll === 1, `scroll=${calls.scroll}`);

// @click-toggled: the `t` toggle runs first, the handler reads the new state.
tgl.click();
check('@click-toggled fires after the toggle', calls['click-toggled'] === 1, `click-toggled=${calls['click-toggled']}`);
check('the toggle really ran (target got .active)', calls.drawerActive === true, `drawerActive=${calls.drawerActive}`);
check('the handler sees its own .toggled class', calls.toggledClass === true, `toggled=${calls.toggledClass}`);
check('@click-toggled gets (ev, el) of the clicked element', calls['id:click-toggled'] === 'tgl', `id=${calls['id:click-toggled']}`);

setTimeout(function () {
    const c = win.__calls;
    check('@scroll-end fires after the burst stops', c['scroll-end'] === 1, `scroll-end=${c['scroll-end']}`);
    check('@scroll-top fires at the top edge', c['scroll-top'] === 1, `scroll-top=${c['scroll-top']}`);
    check('@scroll-bottom fires at the bottom edge', c['scroll-bottom'] === 1, `scroll-bottom=${c['scroll-bottom']}`);

    let failed = false;
    results.forEach(function (r) {
        if (!r.cond) failed = true;
        console.log(`${r.cond ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? '  (' + r.detail + ')' : ''}`);
    });
    process.exit(failed ? 1 : 0);
}, 400);
