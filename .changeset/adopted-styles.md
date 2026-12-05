---
"@chialab/dna": minor
---

Add the static, readonly `adoptedStyles` property to components: the `<style>` elements DNA created in the document head for the global styles of the component, in the order of its `globalStyles` entries. It is set when the component is defined, as a frozen list, and components which use the same entry share the same element. Components without global styles, and components which have not been defined yet, expose an empty list.
