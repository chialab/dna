---
"@chialab/dna": minor
---

Add the `@chialab/dna/utils` entry point, with the `isElement`, `isHTMLElement` and `isText` helpers. They check a node and narrow its type, for example in `this.childNodesBySlot().filter(isHTMLElement)`. The module does not load the rest of the library.
