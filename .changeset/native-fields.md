---
"@chialab/dna": minor
---

Keep the initial value of the properties declared with native class fields, such as `@property() value = 1` with standard decorators, or `value = 1` with the static `properties` getter. Before, the property was `undefined` until the first assignment, unless the code was compiled with `useDefineForClassFields: false`.

The value of a class field, or the one assigned in the constructor, now takes precedence over the `defaultValue` of the property. Before, `defaultValue` replaced it. A derived class can change the default value by declaring the field again. Components that set both with different values start from the one of the field.
