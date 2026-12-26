---
"@chialab/dna": minor
---

Add behaviors: objects with the `connect` and `disconnect` methods that DNA binds to the lifecycle of a component. Before, a component had to connect and disconnect them by hand in `connectedCallback` and `disconnectedCallback`.

- The `@behavior()` decorator binds the behavior of a field: it is connected after the first render, each time the component is connected, and disconnected with it, before the rendered nodes are removed.
- `@behavior({ when: (host) => host.open })` keeps it connected only while the condition is true. The condition is evaluated again after every change of the component.
- The `addBehavior(behavior, options)` and `removeBehavior(behavior)` methods of components do the same without decorators, at any time.
- The `Behavior` and `BehaviorOptions` types describe the contract, which does not depend on DNA.

A component that already defines a method named `addBehavior` or `removeBehavior` overrides the new ones.
