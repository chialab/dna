---
"@chialab/dna": minor
---

The components work in pages whose Content Security Policy allows only the inline styles with a nonce. The `<style>` elements of the global styles get the nonce of the `csp-nonce` meta tag of the page, `<meta property="csp-nonce" nonce="...">`, the same one used by Vite. Before, the browser blocked them and the components had no styles.

- `setNonce(nonce)` sets the nonce when the page cannot have the meta tag. Call it before the components are defined.
- `getNonce()` returns the nonce in use, for the `<style>` elements in the templates, which do not get it on their own: `<style nonce={getNonce()}>`.

A `style` written as a string in a template, such as `<p style="color: red">`, works with these policies too: it is set through the CSSOM instead of the attribute. The text of the attribute is the one normalized by the browser, for example `color: red;`, without the declarations that the browser does not know.
