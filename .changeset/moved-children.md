---
"@chialab/dna": patch
---

A child of a component leaves it when it is moved elsewhere with a native method, for example with `other.append(child)`. Before, the component did not notice it: the child stayed in its `slotChildNodes`, the component did not update, and adding the child back could leave it where it was. It happened with all the methods that insert a node, except when the child was removed first or was moved to another component.

`moveBefore` called on a component adds the node to its children. Before, the node was inserted next to what the component renders.
