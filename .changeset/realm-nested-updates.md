---
"@chialab/dna": patch
---

Render the whole template of a component when one of its function components is updated during the render, for example by a `useState` setter called in the `render` method. Before, the nested update ended the one of the component too: the nodes created afterwards were missing from the page and were listed among the slotted nodes.
