---
"@chialab/dna": minor
---

Add the read-only `rendering` property to components: it is `true` while the component is rendering, from the call of the `render` method until its result has been written to the DOM. A listener can use it to ignore the events dispatched by the render itself. The realm exposes the same state as `updating`.

A component renders again after an error in its `render` method. Before, the error left the component collecting updates, so it ignored every following change until it was updated with `forceUpdate`.
