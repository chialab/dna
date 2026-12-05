---
"@chialab/dna": minor
---

Export `getListeners` and `getObservers`, together with the `Listener` type. Like `getProperties`, they return the listeners and the property observers DNA uses to set up new instances of a component, so tools such as hot module replacement can read and update them.
