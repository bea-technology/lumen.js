// 2026-12-16 (D-20261216-08, the Roxyon kit): a signed-in user's session is rx.js's own (device token, renewal,
// sign-out), and the Base API is reached through rx.js — never a token parked in sessionStorage/localStorage and
// never a fetch/XHR of your own to beaapis.com.
module.exports = {
  id: 'LM-B1',
  severity: 'error',
  title: 'Own session storage or own request to the Roxyon Base API',
  kinds: ['view', 'widget', 'layout', 'js', 'index'],
  ref: 'reference §14.11',
  fix: 'use rx.js: the session is rx.isLoggedIn() / rx.me(), data is rx.get/post/put/patch/delete("/ClassName", data)',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/\b(?:sessionStorage|localStorage)\s*\.\s*setItem\s*\(\s*['"`]([^'"`]{0,60})['"`]/, 'text')) {
      if (/token|auth|session|user|jwt|rxpk|secret|passw|\brx/i.test(m[1])) {
        report(offset, `\`${m[1]}\` kept in browser storage by hand — rx.js owns the session`);
      }
    }
    const lines = file.text.split('\n');
    let at = 0;
    const baseHost = /(?:beaapis\.com|rx\.roxyon\.com)/;
    const transport = /\b(?:fetch|axios|XMLHttpRequest)\b|\$\.(?:ajax|get|post|getJSON)\b/;
    for (const line of lines) {
      if (baseHost.test(line) && transport.test(line)) {
        report(at, 'your own request to the Roxyon Base API — call rx.get/post/put/patch/delete("/ClassName", data) instead');
      }
      at += line.length + 1;
    }
  },
};
