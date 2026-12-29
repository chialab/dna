---
"@chialab/dna": minor
---

`getUniqueId(suffix)` starts with the `id` of the component, when it has one: in `<x-menu-button id="file">`, `getUniqueId('menu')` returns `file-menu`. Before, the ID always had a counter, such as `x-menu-button-1-menu`, and a page could not know it, for example to use it in `aria-describedby`.

- Without a suffix the ID is still generated, because the `id` of the component is already in use. The `useId` hook does not change.
- `id` is now in the `observedAttributes` of every component: when it changes, the component renders again. A component that declares its own `observedAttributes` must include the ones of `super` to follow the changes.

**Check your pages**: an element with the same ID, such as `file-menu`, would now be a duplicate.
