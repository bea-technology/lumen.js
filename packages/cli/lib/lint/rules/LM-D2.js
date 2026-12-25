// Showing, hiding or filling an element by id from script: the next render undoes it, or it fights :if.
module.exports = {
  id: 'LM-D2',
  severity: 'error',
  title: 'Content shown, hidden or filled through the DOM',
  kinds: ['view', 'widget', 'layout'],
  ref: 'reference §5, §6',
  fix: 'keep the state in a top-level variable and use :if / :show / {{ }} in the template',
  check(file, { matches, report }) {
    for (const { m, offset } of matches(/\.\s*(hidden|textContent|innerText)\s*=(?!=)|\.\s*style\s*\.\s*display\s*=(?!=)/, 'code')) {
      report(offset, `\`${m[0].trim()}\` changes what is shown outside the template`);
    }
  },
};
