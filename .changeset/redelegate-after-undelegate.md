---
"@chialab/dna": patch
---

Delegate an event again after all of its listeners have been removed. `undelegateEventListener` removed the native listener when the last delegation of an event was removed, but kept a reference to it, so a later `delegateEventListener` for the same event never added the native listener again and its callbacks were never called.
