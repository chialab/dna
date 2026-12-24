---
"@chialab/dna": minor
---

Add the `cache` option to `compile()`: `compile(string, { cache: true })` compiles a string only once and returns the same template at every call. The template is kept in memory and must not be modified: use it for a limited set of strings rendered many times, such as icons.

Without the option, `compile()` no longer keeps anything in memory. Before, every call stored the result in a cache that was never reused nor emptied, also with the same string.
