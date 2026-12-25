---
"@chialab/dna": patch
---

Keep the initial value of the properties declared with native class fields, such as `@property() value = 1` with standard decorators, or `value = 1` with the static `properties` getter. Before, the property was `undefined` until the first assignment, unless the code was compiled with `useDefineForClassFields: false`. As before, `defaultValue` takes precedence over the value of the field.
