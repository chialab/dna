---
"@chialab/dna": minor
---

The global styles of the components work in pages whose Content Security Policy forbids inline styles, for example `style-src 'self'`. Before, the browser blocked the `<style>` elements and the components had no styles. Now, when the first one is blocked, DNA adds the styles to `document.adoptedStyleSheets`.

Nothing changes in the pages that allow inline styles. Where they are blocked, the browser still reports one violation, the static `adoptedStyles` property of the components is empty, and the styles of the components come after the ones of the page: with the same specificity they win, so use a more specific selector to override them.

A `style` written as a string in a template, such as `<p style="color: red">`, works there too: it is set through the CSSOM instead of the attribute. The text of the attribute is the one normalized by the browser, for example `color: red;`, without the declarations that the browser does not know.
