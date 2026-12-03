---
"@chialab/dna": patch
---

Stop unsetting the properties rendered on a node passed by `ref` when the template stops rendering it or the component is disconnected, as before 4.6.3: unsetting called converters and setters with `undefined`, which could throw. A node named again by the same root, after a reconnect or in another parent, is diffed against what was last written on it, so what is now declared `undefined` is still removed.
