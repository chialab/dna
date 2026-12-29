---
"@chialab/dna": minor
---

A behavior can have an `update` method: it is called after every render of the component, and after its `updatedCallback`, while the behavior is connected. It replaces the calls in `updatedCallback` and in the observers, for the behaviors that depend on the values of the component or on the rendered nodes.

A behavior bound to a component that already has a method with this name is called too: rename the method if it must run only on request.
