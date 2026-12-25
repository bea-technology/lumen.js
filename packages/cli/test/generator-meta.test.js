// 2026-11-19 (owner): a built page must name LumenJS and the release that built it —
// <meta name="generator" content="LumenJS <cli version>"> — so the framework version of any page can be read from the
// page itself instead of guessed from asset names. `lm build` writes it through fcs.withGeneratorMeta(); these checks
// pin the helper's rules and that the build still calls it.
const fs = require('fs');
const path = require('path');
const fcs = require('../lib/fcs.js');

let pass = 0, fail = 0;
function check(name, cond, detail) {
    if (cond) { pass++; console.log('PASS  ' + name); }
    else { fail++; console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}

const version = require('../package.json').version;
const TAG = '<meta name="generator" content="LumenJS ' + version + '">';

check('withGeneratorMeta exists', typeof fcs.withGeneratorMeta === 'function');
if (typeof fcs.withGeneratorMeta === 'function') {
    const out = fcs.withGeneratorMeta('<html><head><title>t</title></head><body>x</body></html>', version);
    check('the tag goes last in <head>, with this CLI\'s own version', out.indexOf(TAG) > out.indexOf('<title>t</title>') && out.indexOf(TAG) < out.indexOf('</head>'), out);
    check('exactly once, and the rest of the page is untouched',
        out.split('<meta name="generator"').length === 2 && out.indexOf('<body>x</body>') > 0, out);

    const upper = fcs.withGeneratorMeta('<html><HEAD></HEAD><body></body></html>', version);
    check('a capitalised </HEAD> is found', upper.indexOf(TAG) >= 0 && upper.indexOf(TAG) < upper.search(/<\/HEAD>/i), upper);

    const noHead = fcs.withGeneratorMeta('<body>bare</body>', version);
    check('a page without </head> gets the tag first', noHead.indexOf(TAG) === 0 && noHead.indexOf('<body>bare</body>') > 0, noHead);

    const kept = fcs.withGeneratorMeta('<head><meta name="generator" content="WordPress 6.7"></head>', version);
    check('a page that already declares its own generator is left alone', kept.indexOf('WordPress 6.7') >= 0 && kept.indexOf('LumenJS ') < 0, kept);

    const keptSingle = fcs.withGeneratorMeta("<head><meta name='generator' content='Other 1.0'></head>", version);
    check('single-quoted generator names count too', keptSingle.indexOf('Other 1.0') >= 0 && keptSingle.indexOf('LumenJS ') < 0, keptSingle);

    const onlyContent = fcs.withGeneratorMeta('<head><meta name="description" content="generator of things"></head>', version);
    check('a "generator" that is only in another tag\'s content is not mistaken for one', onlyContent.indexOf(TAG) >= 0, onlyContent);

    check('no version, no tag', fcs.withGeneratorMeta('<head></head>', '') === '<head></head>' && fcs.withGeneratorMeta('<head></head>') === '<head></head>');
    check('the version is this CLI\'s package.json version, never a literal', fcs.withGeneratorMeta('<head></head>', version).indexOf('LumenJS ' + version) >= 0 && version !== '0.0.0');
}

// The build path itself: `lm build` must write it, from its own version.
const fcsSrc = fs.readFileSync(path.join(__dirname, '..', 'lib', 'fcs.js'), 'utf8');
check('lm build applies withGeneratorMeta to the built index.html', /_indexOut\s*=\s*withGeneratorMeta\(_indexOut, _lmVer\)/.test(fcsSrc));
check('lm build reads the version from the CLI package, not from the project', /_cdnRt\.cliVersion\(\)/.test(fcsSrc));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
