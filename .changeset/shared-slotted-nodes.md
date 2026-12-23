---
"@chialab/dna": patch
---

Keep the slotted nodes that a component passes to another component in its template. Before, when the outer component was removed from the page, the inner one took the nodes for itself, so the outer component was empty when it was added again. Moving only the inner component threw `Node already has a parent realm`.
