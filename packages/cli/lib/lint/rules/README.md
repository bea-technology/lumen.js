# `lm lint` rules — how to add one

Owner decision D-20261214-04: Roxyon AI adds a rule **when the owner asks for one**, through git + tests + a release,
never on its own initiative. A rule turns a mistake that was made for real into an error the next build cannot pass.

## One rule = three files

1. `lib/lint/rules/LM-<X><n>.js` — the next free id in its group:
   - `R` routing and navigation · `D` drawing / rendering · `V` V2 syntax · `E` events and directives · `S` structure
     (incl. MobiusCSS in `index.html`) · `B` Roxyon Base and rx.js · `L` lmlst lists · `M` modals.
2. `test/lint-fixtures/LM-<X><n>/bad.<view|layout|js>` — the smallest file that shows the mistake (from the real case).
3. `test/lint-fixtures/LM-<X><n>/good.<same ext>` — the same thing written the right LumenJS way.

The loader picks the rule up by its file name; `test/lint.test.js` checks that `bad` gives at least one finding of
that rule and `good` gives none. Nothing else to register.

```js
module.exports = {
  id: 'LM-R6',                    // = the file name
  severity: 'error',              // 'error' stops `lm build`; 'warning' prints only (a project may turn a warning off)
  title: 'One line: what is wrong',
  kinds: ['view', 'widget', 'layout', 'js', 'index'],   // which files it reads
  ref: 'reference §14.2',         // where the right way is explained
  fix: 'One line: the right LumenJS way, with a tiny example',
  check(file, { matches, report, project }) {
    // matches(regex, 'code' | 'template' | 'text') -> [{ m, offset }]
    //   code: the <script> parts with comments and string contents blanked; template: the HTML without
    //   script/style/settings/comments; text: the raw file. Offsets are into file.text, so lines are exact.
    for (const { m, offset } of matches(/something wrong/, 'code')) report(offset, 'what this line does wrong');
  },
};
```

Rules of thumb: an error only for code that is wrong every time (a false error blocks a client's build); when a rule
can be wrong sometimes, make it a warning. Say the right way in `fix`, not just what is wrong: the builder fixes from it.
