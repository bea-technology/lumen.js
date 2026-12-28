// 2026-12-28: every search in a table made the page slower until it froze (Rahimoun Academy, admin > players). Showing an
// :if section or adding a :for row builds a new engine, and the old one was never unsubscribed from its parent, so each
// update also ran all the dead ones. And one burst of updates mounted the same sub-view several times over.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const bundleSrc = fs.readFileSync(path.join(__dirname, '../dist/lumenjs-core.js'), 'utf8');
const views = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/section-leak.views.hst.json'), 'utf8'));
const layouts = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/section-leak.layouts.hst.json'), 'utf8'));

const dom = new JSDOM(
    `<!doctype html><body><div app></div><script>${bundleSrc}</script></body>`,
    {
        url: 'http://127.0.0.1:19981/', runScripts: 'dangerously',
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
function check(name, cond, detail) { window.__results.push({ name, cond: !!cond, detail }); }

_vcD = { hstFormatVersion: ${JSON.stringify(1)}, views: ${JSON.stringify(views)}, layouts: ${JSON.stringify(layouts)} };
_csswrk.isStarted = function () { return true; };
appSettings = { App: "[app]", defaultView: "__no_such_view_for_test_harness__" };


// Every engine reachable from the page's own.
function engines(re, seen) {
    seen = seen || new Set();
    if (!re || seen.has(re)) return seen;
    seen.add(re);
    re.sbscrbs.forEach(function (v) { engines(v._re, seen); });
    return seen;
}
function rows() { return document.querySelectorAll('.row').length; }

renderView('home', false, {}).then(async function () {
    var page = document.getElementById('q')._ownerRe;
    await search('');
    check('the whole list shows', rows() === 30, rows());
    var first = engines(page).size;
    for (var i = 0; i < 8; i++) { await search('player 1'); await search(''); }
    check('the list is still right after 16 searches', rows() === 30 && !document.getElementById('load'), rows());
    check('16 searches leave no dead engines behind', engines(page).size === first, first + ' -> ' + engines(page).size);
    await search('player 2');
    check('a shorter list', rows() === 11, rows());
    check('removed rows let go of theirs', engines(page).size < first, engines(page).size);
    await search('nobody');
    check('nothing found', rows() === 0 && !document.querySelector('table'), rows());
    await search('player 7');
    check('and back again', rows() === 1 && document.querySelector('.row').textContent.trim() === 'player 7', rows());

    mount();
    await new Promise(function (r) { setTimeout(r, 80); });
    check('a sub-view mounts', document.getElementById('panel') && document.getElementById('panel').textContent === 'here');
    check('its script ran once, however many updates asked for it', window.__mounts === 1, window.__mounts);

    window.__done = true;
}).catch(function (e) {
    window.__results.push({ name: 'no uncaught error', cond: false, detail: e.message + '\\n' + e.stack });
    window.__done = true;
});
`;

const scriptEl = win.document.createElement('script');
scriptEl.textContent = mainScript;
win.document.body.appendChild(scriptEl);

const deadline = Date.now() + 8000;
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
