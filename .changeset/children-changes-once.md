---
"@chialab/dna": minor
---

Notify the children of a component once per render. Before, a template that rendered 100 nodes into a connected component invoked its `childListChangedCallback`, and rendered it, 100 times. Now they are invoked once, when all the nodes have been added, moved or removed; `childListChangedCallback` still finds the children already rendered. As a consequence, the nodes rendered into a connected component are connected all together at the end, with their own children, instead of one at a time.

Realms have two new methods, `collectChangesStart()` and `collectChangesEnd()`, to notify several changes once.
