---
"@chialab/dna": patch
---

Unset the properties rendered on a node passed by `ref` when the template stops rendering it, and keep them when the node moves to another parent, so that a later render that declares them `undefined` removes them.
