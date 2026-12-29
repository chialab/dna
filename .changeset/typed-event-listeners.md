---
"@chialab/dna": minor
---

`addEventListener` and `removeEventListener` of the components know the types of their events, from the `on…` properties: with `onnext?: EventHandler<CustomEvent<number>>`, the listener of `next` receives a `CustomEvent<number>`. Before, it received a plain `Event` and had to convert it. The native events keep their types, and any other name still gives an `Event`.

Only the types change. When a component declares a native event with its own type, such as `onclose?: EventHandler<CustomEvent<boolean>, true>`, the listener of `close` receives that type. In the methods of the component, where the element is `this`, a custom event is `Event | CustomEvent<number>`.
