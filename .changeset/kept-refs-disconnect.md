---
"@chialab/dna": patch
---

Keep the properties rendered on a node passed by `ref` while its component is disconnected. Since 4.6.3 they were unset as soon as the component was disconnected: every disconnection called the attribute converters and the property observers of those nodes with `undefined`, which threw with converters that did not expect it and with native properties that reject it, such as the `size` of an input. Now they stay on the node, and the next render starts from them: it still removes what the template no longer declares, and unsets the properties of the nodes it does not render any more.
