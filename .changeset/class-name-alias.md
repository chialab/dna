---
"@chialab/dna": minor
---

Support the `className` property of elements in templates as an alias of `class`, with the same notations (string or map of class names) and the same behavior. When both are declared, their class names are merged and `class` wins on a conflict. `className` passed to function components is left untouched.
