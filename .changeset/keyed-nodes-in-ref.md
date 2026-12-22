---
"@chialab/dna": patch
---

Render again the content of the keyed nodes inside of an element passed by `ref` when it is rendered again, e.g. when the component is removed from the page and added again. Before, the keyed nodes came back without the slotted nodes they contained.
