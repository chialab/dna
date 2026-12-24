---
"@chialab/dna": minor
---

Read the attributes of a component written in the HTML of the page before its children. Before, `childListChangedCallback` and the first render were invoked while the component was being upgraded, when its properties still had their default values, and then it was rendered again with the values of the attributes. Now they are invoked by `connectedCallback`, as for the components created by code: attributes, `connectedCallback`, children, render.

As a consequence, the code of a component that runs before `super.connectedCallback()`, and the observers of the properties set by the attributes, no longer find the children in the realm when the component is written in the HTML.

`forceUpdate()` is ignored while a component of the page is being upgraded or hydrated, because it renders as soon as its children are ready.
