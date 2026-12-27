---
"@chialab/dna": minor
---

Components have a read-only `ready` property: it is true from `super.connectedCallback()` to `super.disconnectedCallback()`. Unlike `isConnected`, it is false while the attributes of a component written in the HTML of the page are read, so an observer can use it to leave the initial state to `connectedCallback`.
