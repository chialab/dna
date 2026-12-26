---
"@chialab/dna": minor
---

Add `getDefinition(prototype)`, which returns what a component sets up in its instances: `properties`, `observers`, `listeners` and `behaviors`. A collection is missing if the component does not declare anything for it. The `Definition` type describes it.

`getProperties`, `getObservers` and `getListeners` are deprecated: use the collections of `getDefinition` instead. They still work, but they create the collection if it is missing.

These getters used to share their collections among the classes with the same `is`. Now every class has its own, created when it is finalized by `define`, `@customElement` or `customElements.define`: before that, or on a class that only declares `is`, they throw `Component has not been finalized`. Hot module replacement needs a version of `@chialab/hmr-dna` later than 4.1.0.

The collections of properties and observers do not inherit from `Object.prototype` anymore, so `getProperty(element, 'constructor')` is `undefined`.
