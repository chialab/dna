---
"@chialab/dna": patch
---

Stop unsetting the properties rendered on a node passed by `ref` when the template stops rendering it or the component is disconnected, as before 4.6.3: unsetting called converters and setters with `undefined`, which could throw. A node passed by `ref` keeps its context within the same root, also when it moves to another parent or is rendered again after a reconnect, so what is now declared `undefined` is still removed.
