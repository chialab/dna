---
"@chialab/dna": minor
---

Add the `getComposedId` method to the components. It composes an ID from the `id` of the component, so a page can know the IDs of the template and use them, for example in `aria-describedby`: in `<x-menu-button id="file">`, `getComposedId('menu')` returns `file-menu` and `getComposedId()` returns `file`. Without an `id` it is generated, such as `x-menu-button-1-menu`.

The `getUniqueId` method is deprecated: it works as before, use `getComposedId` instead. The `useId` hook does not change.

`id` is now in the `observedAttributes` of every component: when it changes, the component renders again. A component that declares its own `observedAttributes` must include the ones of `super` to follow the changes.
