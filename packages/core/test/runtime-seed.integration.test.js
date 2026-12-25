// 2026-12-05. The runtime a site loads is NOT `dist/lumenjs-core.js`: it is the seed the CLI ships
// (`packages/cli/lib/files/libs/lm.js`), which `packages/core/build/cdn.js` copies to `cdn/lm.js` with an SRI hash and
// which jsDelivr serves. Those two are generated separately, and on 2026-12-05 they drifted: core sources and dist got
// the globals-save fix, the seed did not, so 2.10.0 published a runtime that still re-serialised the whole store on
// every change, while the test suite (which loads dist) was green. A release that ships nothing must fail loudly here
// instead of looking successful.
//
// This test is the canary: the seed and the dist bundle must carry the SAME globals-save implementation.
const fs = require('fs');
const path = require('path');

const results = [];
const check = (name, cond, detail) => results.push({ name, cond: !!cond, detail });

const seedPath = path.join(__dirname, '..', '..', 'cli', 'lib', 'files', 'libs', 'lm.js');
const distPath = path.join(__dirname, '..', 'dist', 'lumenjs-core.js');
const has = (p) => fs.existsSync(p);
check('the runtime seed exists', has(seedPath), seedPath);
check('the dist bundle exists (run `pnpm build` first)', has(distPath), distPath);

if (has(seedPath) && has(distPath)) {
    const seed = fs.readFileSync(seedPath, 'utf8');
    const dist = fs.readFileSync(distPath, 'utf8');
    const marks = ['__lmGlobalsSave', '_deepReactiveMake', '_markGlobalsDirty', '_globalsKeyJson'];
    for (const m of marks) {
        check('the seed carries ' + m, seed.includes(m), 'seed is missing ' + m + ': the CLI would publish the old runtime');
        check('the dist bundle carries ' + m, dist.includes(m), 'dist is missing ' + m + ': run the build');
    }
    // The exact old line that serialised the whole store on every change must be gone from both.
    const old = 'JSON.stringify(_globalsBackingValue===void 0?{}:_globalsBackingValue)';
    check('the seed no longer serialises the whole store per change', !seed.includes(old), 'the old save is still in the seed');
    check('the dist bundle no longer serialises the whole store per change', !dist.includes(old), 'the old save is still in dist');
    // The seed is what sites load: it must not be older than the fix. Its save must flush at idle, not on a 0-timer.
    // 2026-12-07: the seed had drifted again (2.9/2.10 core fixes never reached sites). It must BE the built dist.
    check('the seed is byte-for-byte the built dist (cp dist/lumenjs-core.js ../cli/lib/files/libs/lm.js)', seed === dist, 'seed and dist differ: copy dist over the seed');
    // 2026-12-07: the @-event index holds weak references (old views were kept alive forever: tabs froze after a while).
    check('the @-event index holds weak references', seed.includes('_lmAtRefs') && seed.includes('WeakRef'), 'strong _lmAtIndex is back');
    check('the old strong-index prune is gone', !seed.includes('set.size>5e3') && !seed.includes('set.size > 5000'), 'old index still present');
    check('the seed flushes at idle time', seed.includes('requestIdleCallback(run,{timeout:1000})') || seed.includes('requestIdleCallback(run,{timeout:1e3})') || seed.includes('requestIdleCallback(run, { timeout: 1000 })'), 'seed still uses setTimeout(run,0) only');
}

let pass = 0, fail = 0;
for (const r of results) {
    if (r.cond) { pass++; console.log('PASS  ' + r.name); }
    else { fail++; console.log('FAIL  ' + r.name + (r.detail ? ' — ' + r.detail : '')); }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
