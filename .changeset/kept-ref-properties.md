---
"@chialab/dna": patch
---

Keep the properties rendered on a node passed by `ref` when the template stops rendering it or the component is disconnected, instead of unsetting them: unsetting called converters and setters with `undefined`, which could throw. A later render of the node starts from those properties, so what it declares `undefined` is still removed. Only listeners and event handlers are removed when the node leaves the template.
