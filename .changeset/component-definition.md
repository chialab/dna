---
"@chialab/dna": minor
---

Add `getDefinition(prototype)`, which returns what a component sets up in its instances: `properties`, `observers`, `listeners` and `behaviors`. A collection is missing if the component does not declare anything for it. The `Definition` type describes it.

`getProperties`, `getObservers` and `getListeners` are deprecated: use the collections of `getDefinition` instead. They still work, but they create the collection if it is missing.

The collections of properties and observers do not inherit from `Object.prototype` anymore, so `getProperty(element, 'constructor')` is `undefined`.
