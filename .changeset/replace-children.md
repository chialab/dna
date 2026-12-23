---
"@chialab/dna": patch
---

Support `replaceChildren` on components: it replaces the slotted nodes, like `append` and `removeChild`, and renders once. Before, it removed the nodes rendered by the component and left the slotted ones in its list.
