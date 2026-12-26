---
"@chialab/dna": patch
---

Add the `eager` option to `@behavior()` and `addBehavior()`. With `eager: true` the behavior is disconnected as soon as a change makes its `when` condition false, before the observers and the events of the property, also while a parent renders the component or during an `assign`. A focus trap, for example, can give the focus back before the component dispatches its `close` event. Behaviors are still connected at the end of the update, and without the option nothing changes.
