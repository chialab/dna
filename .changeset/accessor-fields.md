---
"@chialab/dna": patch
---

Handle the changes of the fields declared with the `accessor` keyword and the standard `@property` and `@state` decorators. Before, their value changed without rendering the component, invoking the observers, dispatching the event, reflecting the attribute and checking the type. Now they work like the other properties. Properties with custom `get` and `set` methods do not change.
