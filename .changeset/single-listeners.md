---
"@chialab/dna": patch
---

Set up the `@listen` and `@observe` methods once when a class with standard decorators is registered with `define`. Before, they were invoked twice for every event and every change, in the component and in the ones that extend it. Components registered with `@customElement` were not affected.
