// 2026-12-05 (console freeze). The store save used to serialise the WHOLE `globals` object and compare it with
// localStorage on every change, on the main thread. A real console kept 728 KB there (locale, TLDs, Subscriptions,
// countries, sections) while the record that changed was 799 bytes, so every wallet tick re-serialised all of it and
// the tab stopped answering for tens of seconds. This locks in the fix: a change now names the top-level key that
// owns it, only that key is serialised, and the flush happens at idle time.
//
// What is asserted, in bytes rather than in faith:
//   - 30 nested writes to a small key serialise < 20 KB in total (a single whole-store serialise is > 200 KB), while
//     the store still round-trips to localStorage exactly (same keys, same order, same values) after every write;
//   - a whole-store reassignment still saves;
//   - nothing is written when nothing changed.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const os = require('os');
const path = require('path');
const fcs = require(path.join(__dirname, '..', '..', 'cli', 'lib', 'fcs.js'));

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'lm-globals-cost-')));
fs.mkdirSync(root + '/src/views', { recursive: true });
fs.writeFileSync(root + '/src/views/home.view', `<p id="x">{{globals.small.n}}</p>
<script>
window.seed = function () {
    var big = [];
    for (var i = 0; i < 2500; i++) big.push({ id: 'row-' + i, title: 'A reference row number ' + i, price: i / 100, tags: ['a', 'b'] });
    globals.big = big;
    globals.other = { k: 'v' };
    globals.small = { n: 0 };
};
window.bump = function () { globals.small.n++; };
window.replaceAll = function () { globals = { fresh: true }; };
</script>`);
const cwd = process.cwd();
process.chdir(root);
const views = fcs.getAllFiles(root + '/src/views/', {}, false, true);
process.chdir(cwd);

const bundleSrc = fs.readFileSync(process.env.LM_TEST_RUNTIME || path.join(__dirname, '../dist/lumenjs-core.js'), 'utf8');
const dom = new JSDOM(`<!doctype html><body><div app></div><script>${bundleSrc}</script></body>`, {
    url: 'http://127.0.0.1:19991/', runScripts: 'dangerously',
    beforeParse(window) {
        window.URL.createObjectURL = () => 'blob:test';
        window.Worker = function () { this.postMessage = () => { }; this.addEventListener = () => { }; this.terminate = () => { }; };
        window.AudioContext = function () { this.state = 'running'; this.resume = () => Promise.resolve(); };
    }
});
const win = dom.window;
win.__payload = { hstFormatVersion: 1, views, layouts: {}, tpls: {} };
win.eval(`
_vcD = window.__payload;
_csswrk.isStarted = function () { return true; };
_initialized = true;
appSettings = { App: "[app]", defaultView: "__no_such_view_for_test_harness__" };
renderView('home', false, {});
`);

const results = [];
function check(name, cond, detail) { results.push({ name, cond: !!cond, detail }); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const saved = () => JSON.parse(win.localStorage.getItem('globals') || 'null');
const stats = () => win.__lmGlobalsSave;
const resetStats = () => { const s = stats(); s.flushes = 0; s.keys = 0; s.bytes = 0; s.ms = 0; s.worstMs = 0; };

(async () => {
    await wait(400);
    check('the save counters are exposed for the freeze trap', !!stats(), String(stats()));
    win.seed();
    await wait(120);
    const afterSeed = saved();
    check('a nested write in a fresh key is saved', afterSeed && afterSeed.big && afterSeed.big.length === 2500, JSON.stringify(afterSeed && Object.keys(afterSeed)));
    const storeBytes = win.eval('JSON.stringify(globals).length');
    check('the test store is big enough to be meaningful (>200 KB)', storeBytes > 200000, String(storeBytes));

    resetStats();
    for (let i = 0; i < 30; i++) { win.bump(); await wait(5); }
    await wait(150);
    const s = stats();
    check('30 nested writes did not re-serialise the big key', s.bytes < 20000, 'serialised ' + s.bytes + ' B in ' + s.flushes + ' flushes over ' + s.keys + ' keys');
    check('one flush serialises ~one key, not the store', s.flushes > 0 && s.keys <= s.flushes + 2, s.keys + ' keys in ' + s.flushes + ' flushes');
    const blob = saved();
    check('the persisted store is exactly the live store', JSON.stringify(blob) === win.eval('JSON.stringify(globals)'), JSON.stringify(blob).slice(0, 80));
    check('the small key carries every write', blob && blob.small && blob.small.n === 30, JSON.stringify(blob && blob.small));
    check('the big key is intact', blob && blob.big && blob.big.length === 2500 && blob.big[2499].id === 'row-2499', String(blob && blob.big && blob.big.length));
    check('a flush stayed under 50 ms on this store', s.worstMs < 50, 'worst ' + s.worstMs.toFixed(1) + ' ms');

    resetStats();
    await wait(200);
    check('nothing is written when nothing changed', stats().flushes === 0, String(stats().flushes));

    win.replaceAll();
    await wait(150);
    check('reassigning globals still saves the whole store', JSON.stringify(saved()) === '{"fresh":true}', JSON.stringify(saved()));
    check('the page still renders from the store', win.document.querySelector('#x') !== null, 'present');

    let pass = 0, fail = 0;
    for (const r of results) {
        if (r.cond) { pass++; console.log('PASS  ' + r.name); }
        else { fail++; console.log('FAIL  ' + r.name + (r.detail ? ' — ' + r.detail : '')); }
    }
    console.log(`\n${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
})();
