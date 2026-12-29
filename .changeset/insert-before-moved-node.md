---
"@chialab/dna": patch
---

Moving the children of a component elsewhere works in two more cases:

- `div.append(child)` no longer throws a `NotFoundError` when the template renders an element without a `key` after the children passed with `ref`. Before, the element was inserted before the moved node, which was not in the same parent any more. The same applies to a function component that reorders its nodes when the node that follows it was moved.
- `div.append(first, second)` moves all the children. Before, the component rendered again after releasing the first one, and took back the others. The same applies to `prepend`, `replaceChildren`, `before`, `after` and `replaceWith`. `childListChangedCallback` is now called once for the whole move.
