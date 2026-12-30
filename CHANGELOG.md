## [3.17.1](https://github.com/chialab/dna/compare/v3.17.0...v3.17.1) (2022-05-24)

## 4.19.0

### Minor Changes

- 4a06e3b: `addEventListener` and `removeEventListener` of the components know the types of their events, from the `on…` properties: with `onnext?: EventHandler<CustomEvent<number>>`, the listener of `next` receives a `CustomEvent<number>`. Before, it received a plain `Event` and had to convert it. The native events keep their types, and any other name still gives an `Event`.
  
  Only the types change. When a component declares a native event with its own type, such as `onclose?: EventHandler<CustomEvent<boolean>, true>`, the listener of `close` receives that type. In the methods of the component, where the element is `this`, a custom event is `Event | CustomEvent<number>`.

### Patch Changes

- a2603ba: The typings of the `HTML` namespace declare the members of the components only once, instead of repeating them for every builtin element.

## 4.18.0

### Minor Changes

- 457de4c: A behavior can have an `update` method: it is called after every render of the component, and after its `updatedCallback`, while the behavior is connected. It replaces the calls in `updatedCallback` and in the observers, for the behaviors that depend on the values of the component or on the rendered nodes.
  
  A behavior bound to a component that already has a method with this name is called too: rename the method if it must run only on request.

## 4.17.0

### Minor Changes

- 8fe2ec7: Add the `getComposedId` method to the components. It composes an ID from the `id` of the component, so a page can know the IDs of the template and use them, for example in `aria-describedby`: in `<x-menu-button id="file">`, `getComposedId('menu')` returns `file-menu` and `getComposedId()` returns `file`. Without an `id` it is generated, such as `x-menu-button-1-menu`.
  
  The `getUniqueId` method is deprecated: it works as before, use `getComposedId` instead. The `useId` hook does not change.
  
  `id` is now in the `observedAttributes` of every component: when it changes, the component renders again. A component that declares its own `observedAttributes` must include the ones of `super` to follow the changes.

## 4.16.1

### Patch Changes

- 04ab6a2: Moving the children of a component elsewhere works in two more cases:
  
  - `div.append(child)` no longer throws a `NotFoundError` when the template renders an element without a `key` after the children passed with `ref`. Before, the element was inserted before the moved node, which was not in the same parent any more. The same applies to a function component that reorders its nodes when the node that follows it was moved.
  - `div.append(first, second)` moves all the children. Before, the component rendered again after releasing the first one, and took back the others. The same applies to `prepend`, `replaceChildren`, `before`, `after` and `replaceWith`. `childListChangedCallback` is now called once for the whole move.

## 4.16.0

### Minor Changes

- 6636520: The components work in pages whose Content Security Policy allows only the inline styles with a nonce. The `<style>` elements of the global styles get the nonce of the `csp-nonce` meta tag of the page, `<meta property="csp-nonce" nonce="...">`, the same one used by Vite. Before, the browser blocked them and the components had no styles.
  
  - `setNonce(nonce)` sets the nonce when the page cannot have the meta tag. Call it before the components are defined.
  - `getNonce()` returns the nonce in use, for the `<style>` elements in the templates, which do not get it on their own: `<style nonce={getNonce()}>`.
  
  A `style` written as a string in a template, such as `<p style="color: red">`, works with these policies too: it is set through the CSSOM instead of the attribute. The text of the attribute is the one normalized by the browser, for example `color: red;`, without the declarations that the browser does not know.

## 4.15.0

### Minor Changes

- 984cedf: Add the `@chialab/dna/utils` entry point, with the `isElement`, `isHTMLElement` and `isText` helpers. They check a node and narrow its type, for example in `this.childNodesBySlot().filter(isHTMLElement)`. The module does not load the rest of the library.

## 4.14.0

### Minor Changes

- 01449b2: Components have a read-only `ready` property: it is true from `super.connectedCallback()` to `super.disconnectedCallback()`. Unlike `isConnected`, it is false while the attributes of a component written in the HTML of the page are read, so an observer can use it to leave the initial state to `connectedCallback`.

### Patch Changes

- dd0f76a: A child of a component leaves it when it is moved elsewhere with a native method, for example with `other.append(child)`. Before, the component did not notice it: the child stayed in its `slotChildNodes`, the component did not update, and adding the child back could leave it where it was. It happened with all the methods that insert a node, except when the child was removed first or was moved to another component.
  
  `moveBefore` called on a component adds the node to its children. Before, the node was inserted next to what the component renders.

## 4.13.1

### Patch Changes

- 6ffba4a: Add the `eager` option to `@behavior()` and `addBehavior()`. With `eager: true` the behavior is disconnected as soon as a change makes its `when` condition false, before the observers and the events of the property, also while a parent renders the component or during an `assign`. A focus trap, for example, can give the focus back before the component dispatches its `close` event. Behaviors are still connected at the end of the update, and without the option nothing changes.

## 4.13.0

### Minor Changes

- 4083d22: Add behaviors: objects with the `connect` and `disconnect` methods that DNA binds to the lifecycle of a component. Before, a component had to connect and disconnect them by hand in `connectedCallback` and `disconnectedCallback`.
  
  - The `@behavior()` decorator binds the behavior of a field: it is connected after the first render, each time the component is connected, and disconnected with it, before the rendered nodes are removed.
  - `@behavior({ when: (host) => host.open })` keeps it connected only while the condition is true. The condition is evaluated again after every change of the component.
  - The `addBehavior(behavior, options)` and `removeBehavior(behavior)` methods of components do the same without decorators, at any time.
  - The `Behavior` and `BehaviorOptions` types describe the contract, which does not depend on DNA.
  
  A component that already defines a method named `addBehavior` or `removeBehavior` overrides the new ones.
- 4083d22: Add `getDefinition(prototype)`, which returns what a component sets up in its instances: `properties`, `observers`, `listeners` and `behaviors`. A collection is missing if the component does not declare anything for it. The `Definition` type describes it.
  
  `getProperties`, `getObservers` and `getListeners` are deprecated: use the collections of `getDefinition` instead. They still work, but they create the collection if it is missing.
  
  These getters used to share their collections among the classes with the same `is`. Now every class has its own, created when it is finalized by `define`, `@customElement` or `customElements.define`: before that, or on a class that only declares `is`, they throw `Component has not been finalized`. Hot module replacement needs a version of `@chialab/hmr-dna` later than 4.1.0.
  
  The collections of properties and observers do not inherit from `Object.prototype` anymore, so `getProperty(element, 'constructor')` is `undefined`.
- ad4bb23: Keep the initial value of the properties declared with native class fields, such as `@property() value = 1` with standard decorators, or `value = 1` with the static `properties` getter. Before, the property was `undefined` until the first assignment, unless the code was compiled with `useDefineForClassFields: false`.
  
  The value of a class field, or the one assigned in the constructor, now takes precedence over the `defaultValue` of the property. Before, `defaultValue` replaced it. A derived class can change the default value by declaring the field again. Components that set both with different values start from the one of the field.

### Patch Changes

- a39bff2: Handle the changes of the fields declared with the `accessor` keyword and the standard `@property` and `@state` decorators. Before, their value changed without rendering the component, invoking the observers, dispatching the event, reflecting the attribute and checking the type. Now they work like the other properties. Properties with custom `get` and `set` methods do not change.
- 7584b5b: Set up the `@listen` and `@observe` methods once when a class with standard decorators is registered with `define`. Before, they were invoked twice for every event and every change, in the component and in the ones that extend it. Components registered with `@customElement` were not affected.

## 4.12.0

### Minor Changes

- af6867d: Add the `cache` option to `compile()`: `compile(string, { cache: true })` compiles a string only once and returns the same template at every call. The template is kept in memory and must not be modified: use it for a limited set of strings rendered many times, such as icons.
  
  Without the option, `compile()` no longer keeps anything in memory. Before, every call stored the result in a cache that was never reused nor emptied, also with the same string.

## 4.11.0

### Minor Changes

- a57d046: Read the attributes of a component written in the HTML of the page before its children. Before, `childListChangedCallback` and the first render were invoked while the component was being upgraded, when its properties still had their default values, and then it was rendered again with the values of the attributes. Now they are invoked by `connectedCallback`, as for the components created by code: attributes, `connectedCallback`, children, render.
  
  As a consequence, the code of a component that runs before `super.connectedCallback()`, and the observers of the properties set by the attributes, no longer find the children in the realm when the component is written in the HTML.
  
  `forceUpdate()` is ignored while a component of the page is being upgraded or hydrated, because it renders as soon as its children are ready.

## 4.10.0

### Minor Changes

- 8bed6db: Notify the children of a component once per render. Before, a template that rendered 100 nodes into a connected component invoked its `childListChangedCallback`, and rendered it, 100 times. Now they are invoked once, when all the nodes have been added, moved or removed; `childListChangedCallback` still finds the children already rendered. As a consequence, the nodes rendered into a connected component are connected all together at the end, with their own children, instead of one at a time.
  
  Realms have two new methods, `collectChangesStart()` and `collectChangesEnd()`, to notify several changes once.

## 4.9.0

### Minor Changes

- a21b276: Add the read-only `rendering` property to components: it is `true` while the component is rendering, from the call of the `render` method until its result has been written to the DOM. A listener can use it to ignore the events dispatched by the render itself. The realm exposes the same state as `updating`.
  
  A component renders again after an error in its `render` method. Before, the error left the component collecting updates, so it ignored every following change until it was updated with `forceUpdate`.

### Patch Changes

- 545f59c: Render the whole template of a component when one of its function components is updated during the render, for example by a `useState` setter called in the `render` method. Before, the nested update ended the one of the component too: the nodes created afterwards were missing from the page and were listed among the slotted nodes.

## 4.8.2

### Patch Changes

- 196bac6: Keep the slotted nodes that a component passes to another component in its template. Before, when the outer component was removed from the page, the inner one took the nodes for itself, so the outer component was empty when it was added again. Moving only the inner component threw `Node already has a parent realm`.

## 4.8.1

### Patch Changes

- cfa5181: Render again the content of the keyed nodes inside of an element passed by `ref` when it is rendered again, e.g. when the component is removed from the page and added again. Before, the keyed nodes came back without the slotted nodes they contained.
- 3d505a8: Support `replaceChildren` on components: it replaces the slotted nodes, like `append` and `removeChild`, and renders once. Before, it removed the nodes rendered by the component and left the slotted ones in its list.

## 4.8.0

### Minor Changes

- c200f5d: Support the `className` property of elements in templates as an alias of `class`, with the same notations (string or map of class names) and the same behavior. When both are declared, their class names are merged and `class` wins on a conflict. `className` passed to function components is left untouched.

## 4.7.0

### Minor Changes

- 7dda79a: Add the static, readonly `adoptedStyles` property to components: the `<style>` elements DNA created in the document head for the global styles of the component, in the order of its `globalStyles` entries. It is set when the component is defined, as a frozen list, and components which use the same entry share the same element. Components without global styles, and components which have not been defined yet, expose an empty list.
- bb8c432: Export `getListeners` and `getObservers`, together with the `Listener` type. Like `getProperties`, they return the listeners and the property observers DNA uses to set up new instances of a component, so tools such as hot module replacement can read and update them.

### Patch Changes

- 665ff7a: Define the event handler properties created by `@fires` as configurable, like the properties created by `@property` and `@state`, so that they can be redefined or removed from the prototype.
- 54a2180: Delegate an event again after all of its listeners have been removed. `undelegateEventListener` removed the native listener when the last delegation of an event was removed, but kept a reference to it, so a later `delegateEventListener` for the same event never added the native listener again and its callbacks were never called.

## 4.6.4

### Patch Changes

- 089549d: Stop unsetting the properties rendered on a node passed by `ref` when the template stops rendering it or the component is disconnected, as before 4.6.3: unsetting called converters and setters with `undefined`, which could throw. A node passed by `ref` keeps its context within the same root, also when it moves to another parent or is rendered again after a reconnect, so what is now declared `undefined` is still removed.

## 4.6.3

### Patch Changes

- 446f92d: Unset the properties rendered on a node passed by `ref` when the template stops rendering it, and keep them when the node moves to another parent, so that a later render that declares them `undefined` removes them.

## 4.6.2

### Patch Changes

- 619aa31: Fix slotted children being dropped when appending strings or duplicated nodes.

## 4.6.1

### Patch Changes

- 318f8f3: Correctly move children across the realm.

## 4.6.0

### Minor Changes

- 8f6ecd2: The hooks can be imported.

  `useState`, `useRef`, `useMemo`, `useCallback`, `useEffect`, `useElement`, `useId` and `useRenderContext` are exported from the package and called like the functions they are. A hook is called from inside a function component, so the fragment it belongs to is the one the renderer is walking: there is nothing to hand over.

  ```tsx
  import { render, useEffect, useState } from "@chialab/dna";

  const Counter = () => {
    const [count, setCount] = useState(0);
    useEffect(() => (document.title = `${count}`), [count]);

    return (
      <button type="button" onclick={() => setCount(count + 1)}>
        {count}
      </button>
    );
  };
  ```

  The second argument a function component receives still holds them all, and goes on working unchanged — it is one object for the whole page now rather than one built for each fragment, so destructuring it gives the same functions every render. A hook called with no function component rendering throws instead of writing into whatever rendered last.

- b9a8974: Introducing the `useRef` and `useCallback` hooks.
- b9a8974: Support functional updates in the `useState` setter.
- b9a8974: Export the `Effect`, `Ref` and `StateAction` hook types.
- cc0ec5e: Introducing the `useElement` hook.

### Patch Changes

- 36e9c5c: Keep the state of a function component displaced by a keyed sibling.

  A keyed node moving up to the cursor exchanges places with whatever sits there, which costs one copy instead of one per sibling in between. A function component cannot take part in that exchange: its marker and the nodes it rendered are one contiguous range, and sending the marker to the slot the keyed node came from split the range in two. The walk no longer recognised the fragment and built a marker and a set of hooks of its own, so `useState` started over and `useEffect` ran again as if it had just been mounted. The range moves whole in that case, and only nodes that occupy a single slot are exchanged.

- 36e9c5c: Fix the lifecycle of keyed nodes dropped or moved while reordering.

  A keyed node detached to make room for another one skipped the cleanup pass: when it was really gone its `useEffect` cleanups never ran and its state was orphaned, and when it was re-attached at another position a new render context was created for it, dropping the hooks state that the key is meant to preserve. Detached contexts are now released once the render has settled, and a keyed function component keeps its own context across a reorder.

- 36e9c5c: Reflect and observe the value a property setter returned.

  A property declaring a `setter` handed the assigned value to `propertyChangedCallback` and `stateChangedCallback` while handing the transformed one to its observers, so the attribute reflected the value before the transformation.

- 36e9c5c: Stop emptying the subtree of a node the render removes.
- 36e9c5c: Leave nothing behind when a property is no longer declared.

  A property the previous render had set and this one does not was written the value it no longer has, which a property that holds a string shows as it is: dropping `title` left `title="undefined"` on the node, and dropping the `value` of a form field left the field holding the word rather than nothing. The property is emptied and the attribute removed, so the node is left as it would have been had the property never been declared. An attribute a template declares `false` is unaffected: for `draggable` that is one of the values it takes, not the absence of it.

- 8f6ecd2: Keep the state of a render out of the contexts it walks.

  How deep a render is, where it is among the children of a parent, how much it moved, what it detached, which pass is running and the registry of the nodes it placed are all true of the render rather than of the nodes it visits. They lived on the render root, so every other context declared a field for each of them and left it empty — thousands of times over for a list of a thousand rows. They belong to the render now, and a context carries six fields fewer.

  `Context`, which `useRenderContext` returns, no longer declares `contexts`, `_cursor`, `_shift`, `_detached`, `_depth` or `_releasing`. It is the bookkeeping of the renderer and is marked internal: nothing outside it should read those.

- 36e9c5c: Make rendering a long list linear again.
- 36e9c5c: Render with fewer allocations and fewer reads of the DOM.

  A render no longer pays for what it does not use: the children list of a context, the node registry of a render root, the queue of the effects of a fragment and the list of the contexts a render detached are all created the moment something is put in them, the empty result of a `class` or a `style` conversion is shared instead of being allocated at each call, and the indexes a reorder works on are held in typed arrays. An element the render has just created is written straight away, without first asking the DOM what it already holds, and a plain tag is created without going through the custom elements registry or a namespace it does not need. Where a context sits among its siblings is remembered on the context itself, so a reorder no longer scans the list for each of them, and a subtree that holds nothing to release is dropped in a single step instead of being walked node by node.

  The hooks of a function component are built once and belong to the fragment, so the `useState` setter now keeps its identity across renders: a `useCallback` or a `useEffect` that lists it among its dependencies is no longer invalidated by every render.

  The state a render keeps while it walks — how deep it is, the contexts it detached — belongs to the root it started from rather than being shared by every render root of the page.

- 36e9c5c: Reorder keyed children with the minimum number of moves.
- 36e9c5c: Fix the identity of keyed children when a function component re-renders alone.

  The keys of the children of a function component were registered in the parent context, while a fragment-scoped re-render looks them up in the context of the function component itself. So every update driven from inside a function component — a `useState` setter — found an empty registry and re-created all of its keyed children instead of moving them. The children of a function component are now a key scope of their own, consistent between a render of the whole tree and a render of the single fragment.

## 4.5.2

### Patch Changes

- eea8b78: Use specific feature detection for browser apis.

## 4.5.1

### Patch Changes

- 4dfacf1: Move `globalStyles` to the top of the `<head>` element.

## 4.5.0

### Minor Changes

- 246d231: Add support for importing `globalStyles`.

## 4.4.6

### Patch Changes

- 521922c: Add inert global attribute to the list.

## 4.4.5

### Patch Changes

- 3e7ff72: Add support for frameworks that run hydration.

## 4.4.4

### Patch Changes

- de3ad89: Fix rendering when Realm exists but element is not yet connected (polyfilled elements case).

## 4.4.3

### Patch Changes

- 9f94ba6: Fix polyfilled component scope on Realm changes.

## 4.4.2

### Patch Changes

- 63eff35: Bind decorated properties to prototype.

## 4.4.1

### Patch Changes

- ca80679: Collect properties, observers and listeners by component name.
- bce3dd9: Fix `Symbol.metadata` typings.
- 16b139f: Fix listeners bound reference.

## 4.4.0

### Minor Changes

- 5456c52: Add support for `on:` event listeners in order to improve listeners typings.
- d930319: Add `svelte` typings integration.
- 91eaf98: Clean up rendering state when removing a node.
- 91eaf98: Components now only render when connected.
- 03f3830: Introducing `@fires` decorator for custom events.
- 688b198: Improve JSX typings.
- 207d5b8: Introducing the `childListChangedCallback`.
- 8d82190: Move properties hooks before observers.
- 48de4e6: Scope CSS text using DOM api.
- 91eaf98: Node slotting now works only for methods that actually mutate the tree.
- cbc9280: Introducing the `useId` hook and the `getUniqueId` method.
- 879e016: Introducing the `useEffect` hook.

### Patch Changes

- 4ac523d: Polyfill `createElementNS` and `importNode` for custom elements support in Safari.
- 1bd3452: Fix life cycle during initialization.
- cb3a0dd: Declare DNA `IntrinsicAttributes` and `IntrinsicElements` only when using JSX runtime.
- b3563a5: Prevent double `connectedCallback` invokation when upgrading via polyfill.
- fda24a5: Do not throw when a child is already been removed when rendering.
- 5e11f50: Fix keyed function conmponents re-render after state changed.
- 76209ec: Make `EventHandler` compatible with core event handlers.
- b281fa2: Fix JSX typings with extended elements.
- 5799e50: Fix render state cleanup once disconnected.
- 8229dd7: Do not proxy host element.
- 68afc33: Handle `slotChildNodes` when component is not connected.
- 9573913: Restore deprecated `Realm.childNodesBySlot` method.
- bd60abc: Improve compatibility with other frameworks without breaking tree traversal.
- b0a5a9b: Add params to `EventHandler` to override core event handlers.
- b1fc35e: Set `is` attribute if the element is not a custom element (yet).
- a11f565: Reduce prototype polluting.
- 918fee4: Improve frameworks compatibility.
- 2879385: Export `Members` and `Attrs` types.
- 57197a0: Move `Realm` method to prototype level again.

## 4.4.0-beta.16

### Minor Changes

- cbc9280: Introducing the `useId` hook and the `getUniqueId` method.

### Patch Changes

- 9573913: Restore deprecated `Realm.childNodesBySlot` method.

## 4.4.0-beta.15

### Patch Changes

- fda24a5: Do not throw when a child is already been removed when rendering.
- 68afc33: Handle `slotChildNodes` when component is not connected.

## 4.4.0-beta.14

### Patch Changes

- b0a5a9b: Add params to `EventHandler` to override core event handlers.

## 4.4.0-beta.13

### Patch Changes

- 76209ec: Make `EventHandler` compatible with core event handlers.

## 4.4.0-beta.12

### Patch Changes

- 2879385: Export `Members` and `Attrs` types.

## 4.4.0-beta.11

### Minor Changes

- 5456c52: Add support for `on:` event listeners in order to improve listeners typings.
- d930319: Add `svelte` typings integration.
- 03f3830: Introducing `@fires` decorator for custom events.
- 688b198: Improve JSX typings.
- 8d82190: Move properties hooks before observers.
- 48de4e6: Scope CSS text using DOM api.

### Patch Changes

- 4ac523d: Polyfill `createElementNS` and `importNode` for custom elements support in Safari.
- cb3a0dd: Declare DNA `IntrinsicAttributes` and `IntrinsicElements` only when using JSX runtime.
- b281fa2: Fix JSX typings with extended elements.

## 4.4.0-beta.10

### Patch Changes

- 5ae07ca: Reduce prototype polluting.

## 4.4.0-beta.9

### Patch Changes

- 99c042d: Improve frameworks compatibility.

## 4.4.0-beta.8

### Patch Changes

- 1d7e94a: Fix life cycle during initialization.

## 4.4.0-beta.7

### Patch Changes

- 2db6069: Move `Realm` method to prototype level again.

## 4.4.0-beta.6

### Patch Changes

- 6473dff: Do not proxy host element.

## 4.4.0-beta.5

### Patch Changes

- cb1f494: Improve compatibility with other frameworks without breaking tree traversal.

## 4.4.0-beta.4

### Patch Changes

- 13210b9: Set `is` attribute if the element is not a custom element (yet).

## 4.4.0-beta.3

### Patch Changes

- 0bf804b: Prevent double `connectedCallback` invokation when upgrading via polyfill.

## 4.4.0-beta.2

### Patch Changes

- f9e7289: Fix render state cleanup once disconnected.

## 4.4.0-beta.1

### Patch Changes

- 64b6e67: Fix keyed function conmponents re-render after state changed.

## 4.4.0-beta.0

### Minor Changes

- 26984f1: Clean up rendering state when removing a node.
- 26984f1: Components now only render when connected.
- c5df947: Introducing the `childListChangedCallback`.
- 26984f1: Node slotting now works only for methods that actually mutate the tree.
- 9efebb6: Introducing the `useEffect` hook.

## 4.3.1

### Patch Changes

- c42cf28: Fix reset of `class` and `style` properties.
- 4c6348c: Fix keyed function conmponents re-render after state changed.

## 4.3.0

### Minor Changes

- 692e1d3: Convert `Fragnment` into a function in order to support TypeScript ^5.7

## 4.2.1

### Patch Changes

- 45f0420: Correctly memoize `$parse` directive.

## 4.2.0

### Minor Changes

- 41a1b35: Restore node properties after upgrade.

## 4.1.2

### Patch Changes

- 2287eda: Polyfill `Node.prototype.cloneNode` behavior for Safari.

## 4.1.1

### Patch Changes

- 1b17025: Polyfill `document.createElement` and `Element.prototype.innerHTML` behaviors for Safari.

## 4.1.0

### Minor Changes

- baef96b: Use `TreeWalker` for custom elements polyfill.

## 4.0.7

### Patch Changes

- 688da65: Remove `any` properties from the base `HTMLFormElement` when computing JSX props.

## 4.0.6

### Patch Changes

- d63ed8e: Fix render cycle cleanup.

## 4.0.5

### Patch Changes

- 3fd85a7: Reuse render context for referenced nodes.
- 8f65687: Fix runtime error while moving and replacing slot nodes in the same render cycle.

## 4.0.4

### Patch Changes

- 9c06bf3: Prevent calling `fromAttribute` when attribute set by property.

## 4.0.3

### Patch Changes

- 8ae7c63: Replace `context` argument with `useRenderContext` hook.

## 4.0.2

### Patch Changes

- e202353: Correctly queue multiple assign during rendering cycle.

## 4.0.1

### Patch Changes

- 9ec10fe: Fix root node type in `customElements.upgrade` polyfill.
- 197d483: Fix setting value to textarea via render.

## 4.0.0

### Major Changes

- e77bbc9: Remove Observable builtin support.
- 9bac484: Remove support for node environment.
- ad55600: Refactored function components hooks.
- c8dafc0: Add `shouldUpdate` and `requestUpdate` component methods.
- 02d314e: Use quantum to handle component slotted children in light DOM.
- 02d314e: Expose `$await` and `$pipe` directives to treat promises and observables.
- 41ded18: Rename `builtins` to `HTML` namespace.
- 8e63e39: Add `updatedCallback` component method.
- b24f0e6: Remove target handling from `@listen` decorator.
- 5f108c0: Remove support for HTML constructors in rendering.

### Minor Changes

- 0bb72a6: The `define` method now returns the decorated constructor.
- 93a980a: Externalize htm and quantum packages.
- 0bb72a6: Remove `customElementPrototype` decorator.
- 7ed3a2e: Define `tagName` property to component constructors.

### Patch Changes

- ec8bf4a: Better typings for `define` and `extend` methods.
- be5a445: Update Quantum
- 33b0a0d: Fix recursive `connectedCallback` for polyfilled elements.
- eec481f: Pass context to function component.
- cfb6f5f: Improve and fixing typings.
- 04f9e02: Handle component properties in rendering.
- 7d3ab21: Fix setting property on native elements during render.
- 1224baf: Move element initialization to `inizitialize` method.
- a163273: Remove internal `VComponent` type.
- c9d3e40: Fix components render cycle.
- 0b4a9c2: Globally check polyfilled custom elements.
- 94e919c: Improve builtin classes typings.
- d218fe1: Use `event.composedPath()` for event delegation.
- 8c0b0a3: Treat Quantum as dependency.

## 4.0.0-alpha.16

### Patch Changes

- eec481f: Pass context to function component.

## 4.0.0-alpha.15

### Patch Changes

- 33b0a0d: Fix recursive `connectedCallback` for polyfilled elements.

## 4.0.0-alpha.14

### Patch Changes

- 04f9e02: Handle component properties in rendering.

## 4.0.0-alpha.13

### Major Changes

- ad55600: Refactored function components hooks.

### Patch Changes

- 7d3ab21: Fix setting property on native elements during render.

## 4.0.0-alpha.12

### Patch Changes

- a163273: Remove internal `VComponent` type.

## 4.0.0-alpha.11

### Major Changes

- 5f108c0: Remove support for HTML constructors in rendering.

## 4.0.0-alpha.10

### Major Changes

- b24f0e6: Remove target handling from `@listen` decorator.

## 4.0.0-alpha.9

### Major Changes

- e77bbc9: Remove Observable builtin support.

### Patch Changes

- ec8bf4a: Better typings for `define` and `extend` methods.

## 4.0.0-alpha.8

### Major Changes

- 41ded18: Rename `builtins` to `HTML` namespace.

### Minor Changes

- 7ed3a2e: Define `tagName` property to component constructors.

## 4.0.0-alpha.7

### Patch Changes

- d218fe1: Use `event.composedPath()` for event delegation.

## 4.0.0-alpha.6

### Major Changes

- c8dafc0: Add `shouldUpdate` and `requestUpdate` component methods.
- 8e63e39: Add `updatedCallback` component method.

### Patch Changes

- 0b4a9c2: Globally check polyfilled custom elements.

## 4.0.0-alpha.5

### Minor Changes

- 93a980a: Externalize htm and quantum packages.

### Patch Changes

- c9d3e40: Fix components render cycle.
- 8c0b0a3: Treat Quantum as dependency.

## 4.0.0-alpha.4

### Patch Changes

- be5a445: Update Quantum
- 1224baf: Move element initialization to `inizitialize` method.

## 4.0.0-alpha.3

### Patch Changes

- 94e919c: Improve builtin classes typings.

## 4.0.0-alpha.2

### Patch Changes

- cfb6f5f: Improve and fixing typings.

## 4.0.0-alpha.1

### Minor Changes

- 0bb72a6: The `define` method now returns the decorated constructor.
- 0bb72a6: Remove `customElementPrototype` decorator.

## 4.0.0-alpha.0

### Major Changes

- 9bac484: Remove support for node environment.
- 02d314e: Use quantum to handle component slotted children in light DOM.
- 02d314e: Expose `$await` and `$pipe` directives to treat promises and observables.

## 3.22.0

### Minor Changes

- 98dc11d: Refactored component properties typings for better typecheck perfomances and JSX support.

### Patch Changes

- c5c7e44: Cleanup component class typings
- 98dc11d: Do not expose internal `watchedProperties` field for components.
- 764669e: Fix parent children renderers

## 3.22.0-beta.0

### Minor Changes

- 98dc11d: Refactored component properties typings for better typecheck perfomances and JSX support.

### Patch Changes

- 98dc11d: Do not expose internal `watchedProperties` field for components.
- 764669e: Fix parent children renderers

## 3.21.8

### Patch Changes

- f3e5cc4: Correctly upgrade builtin elements in safari on document interactive.

## 3.21.7

### Patch Changes

- f5e062a: Export `jsxDEV` symbol.

## 3.21.6

### Patch Changes

- eaf752e: Fixed JSX properties typings.

## 3.21.5

### Patch Changes

- 389291d: Fix previous build.

## 3.21.4

### Patch Changes

- 422ea43: Fix jsx-runtime main module import.

## 3.21.3

### Patch Changes

- 496b35a: Preserve fragment keys after multiple renders

## 3.21.2

### Patch Changes

- cf416fb: Correctly move slotted nodes

## 3.21.1

### Patch Changes

- 883de6c: Fix context owner for temporary elements

## 3.21.0

### Minor Changes

- a8e3caf: Collect slot children updates

### Patch Changes

- 0624242: Fix detection for custom element initialized by the parser

## 3.20.9

### Patch Changes

- f9620f9: Fix SSR-ed components owner

## 3.20.8

### Patch Changes

- 93bb3c2: Fix children rendering with context ownership
- 098d8a4: Handle ts `getDecorators` in analyzer

## 3.20.7

### Patch Changes

- Fixed render root for SSR-ed components.

## 3.20.6

### Patch Changes

- Create properties prototype chain only during property definition.

## 3.20.5

### Patch Changes

- Fix re-render emptied virtual nodes (again)

## 3.20.4

### Patch Changes

- Fix re-rendering of emptied nodes

## 3.20.3

### Patch Changes

- Fixed render of slotted text with sibling text template

## 3.20.2

### Patch Changes

- Fix JSX runtime with keyed nodes

## 3.20.1

### Patch Changes

- Ensure the JSX runtime transformation uses array

## 3.20.0

### Minor Changes

- 1b128ec: Render nodes against internal render state instead of actual childNodes

### Patch Changes

- e5adda7: Refactored root context handling
- 4165871: Introduce the `customElementPrototype` decorator for base Component classes.
- 98c3381: Preserve root render context for properties
- c7f0337: Fix context for slotted items.
- 785d6f0: Render should return a shallow clone of the child list

## 3.20.0-beta.5

### Patch Changes

- Introduce the `customElementPrototype` decorator for base Component classes.

## 3.20.0-beta.4

### Patch Changes

- Fix context for slotted items.

## 3.20.0-beta.3

### Patch Changes

- Preserve root render context for properties

## 3.20.0-beta.2

### Patch Changes

- Render should return a shallow clone of the child list

## 3.20.0-beta.1

### Patch Changes

- Refactored root context handling

## 3.20.0-beta.0

### Minor Changes

- 1b128ec: Render nodes against internal render state instead of actual childNodes

## 3.19.1

### Patch Changes

- 18f4463: Fix render component instance check

## 3.19.0

### Minor Changes

- fce7ac5: Integration fixes, tests and docs

## 3.18.2

### Patch Changes

- Correctly read properties from slotted contexts.

## 3.18.1

### Patch Changes

- 36c2f17: Revert sideEffects flag

## 3.18.0

### Minor Changes

- bcee8c3: Make it fully tree shakable

### Bug Fixes

- keyed function components re-render ([d436f6b](https://github.com/chialab/dna/commit/d436f6bcdf9a65e52eabd1261dac0061a5f66199))
- slot default in older browsers ([9104e3a](https://github.com/chialab/dna/commit/9104e3ae2067314c448fd43b9010ae5c6e0899af))

# [3.17.0](https://github.com/chialab/dna/compare/v3.16.1...v3.17.0) (2022-04-26)

### Features

- add update config to properties ([ec0e4fc](https://github.com/chialab/dna/commit/ec0e4fc86544308bb73b223f2a68ca83f4c84c51))

## [3.16.1](https://github.com/chialab/dna/compare/v3.16.0...v3.16.1) (2022-03-29)

### Bug Fixes

- analyzer attribute name ([58eb34f](https://github.com/chialab/dna/commit/58eb34f4b047f13b4e08a6ac25054a60db39cbfd))

# [3.16.0](https://github.com/chialab/dna/compare/v3.15.0...v3.16.0) (2022-03-28)

### Features

- expose VAttrs and VProps ([6ac393f](https://github.com/chialab/dna/commit/6ac393f5151fdc2382d62fd7ccd29d5365c4f40b))

# [3.15.0](https://github.com/chialab/dna/compare/v3.14.6...v3.15.0) (2022-03-28)

## [3.14.6](https://github.com/chialab/dna/compare/v3.14.5...v3.14.6) (2022-03-18)

### Bug Fixes

- do not merge property observers across inheritance ([8a6df78](https://github.com/chialab/dna/commit/8a6df78bc8281377b1785d4b174732306b8c8093))

## [3.14.5](https://github.com/chialab/dna/compare/v3.14.4...v3.14.5) (2022-01-13)

### Bug Fixes

- render components document load ([19b57fb](https://github.com/chialab/dna/commit/19b57fb5f3de6f44c6347d87918f169da48d3783))

## [3.14.4](https://github.com/chialab/dna/compare/v3.14.3...v3.14.4) (2022-01-12)

### Bug Fixes

- prevent unnecessary update ([9537fa2](https://github.com/chialab/dna/commit/9537fa21c749505e773c5ac61ce2abf6d06b1c83))

## [3.14.3](https://github.com/chialab/dna/compare/v3.14.2...v3.14.3) (2022-01-03)

### Bug Fixes

- virtual dom for slotted children ([d592401](https://github.com/chialab/dna/commit/d5924011f4181080dfca0cef59415b83fd466639))

## [3.14.2](https://github.com/chialab/dna/compare/v3.14.1...v3.14.2) (2022-01-03)

### Bug Fixes

- do not reuse slotted children in vdom ([b4a4fe5](https://github.com/chialab/dna/commit/b4a4fe569036e9c774e464245f00ec6b122ac026))

## [3.14.1](https://github.com/chialab/dna/compare/v3.14.0...v3.14.1) (2021-12-22)

### Bug Fixes

- key function components ([d8f7878](https://github.com/chialab/dna/commit/d8f78783cdb708f2240c8cdd6d92656186019b83))

# [3.14.0](https://github.com/chialab/dna/compare/v3.13.6...v3.14.0) (2021-12-17)

## [3.13.6](https://github.com/chialab/dna/compare/v3.13.5...v3.13.6) (2021-12-15)

### Bug Fixes

- ts inference for listener ([b5329c9](https://github.com/chialab/dna/commit/b5329c9294e3bab897fbd9b15afc8ce6182571f4))

## [3.13.4](https://github.com/chialab/dna/compare/v3.13.3...v3.13.4) (2021-12-14)

### Bug Fixes

- store properties using rootContext ([5c306ad](https://github.com/chialab/dna/commit/5c306adb1572c8f09617128b15cd76c8b8ec38a5))
- use isCOnnected helper ([b727ec6](https://github.com/chialab/dna/commit/b727ec6a01137db151196b5699ba0afdc0e12445))

## [3.13.3](https://github.com/chialab/dna/compare/v3.13.2...v3.13.3) (2021-10-26)

### Bug Fixes

- do not store global context key ([7a6866e](https://github.com/chialab/dna/commit/7a6866e553761d461e9ef96bd3db8244083b36b8))

## [3.13.2](https://github.com/chialab/dna/compare/v3.13.1...v3.13.2) (2021-10-22)

### Bug Fixes

- contains checks ([4fa1d15](https://github.com/chialab/dna/commit/4fa1d1525dcb397d26a3228ff5a6642ad5284803))

## [3.13.1](https://github.com/chialab/dna/compare/v3.13.0...v3.13.1) (2021-10-22)

### Bug Fixes

- render root check ([46bbe49](https://github.com/chialab/dna/commit/46bbe493dc138f0c0ad8929cdde5e94621069316))
- revert render with default context ([4a7436e](https://github.com/chialab/dna/commit/4a7436e9ac5f471e6c16a2405397ecab50837e78))

# [3.13.0](https://github.com/chialab/dna/compare/v3.12.1...v3.13.0) (2021-10-21)

### Bug Fixes

- ie11 tests ([c3f436d](https://github.com/chialab/dna/commit/c3f436d211c51f4e59c4af27efcad124bbbf40c9))
- pass root context to default render fn ([b237b85](https://github.com/chialab/dna/commit/b237b8557be317b59a2e86b5e0d77959f0839f04))
- root context and multi slots ([14761d0](https://github.com/chialab/dna/commit/14761d0f809f5e53e0e825648ea8489f4c799fb0))

## [3.12.1](https://github.com/chialab/dna/compare/v3.12.0...v3.12.1) (2021-10-05)

### Bug Fixes

- move slot across roots ([41f33c5](https://github.com/chialab/dna/commit/41f33c5bc4fc42e9a8075257d7ba9628d0858a10))

# [3.12.0](https://github.com/chialab/dna/compare/v3.11.1...v3.12.0) (2021-10-04)

## [3.11.1](https://github.com/chialab/dna/compare/v3.11.0...v3.11.1) (2021-10-04)

### Bug Fixes

- diff for referenced nodes ([1ee38f0](https://github.com/chialab/dna/commit/1ee38f0aba934b1aa72cac4d11c11d2d48a217c4))
- use global namespace alias ([702eaba](https://github.com/chialab/dna/commit/702eaba0e2406674a5726a85f38b7ff0186d6a11))

# [3.11.0](https://github.com/chialab/dna/compare/v3.10.1...v3.11.0) (2021-09-30)

### Features

- export common global constructors ([9a89461](https://github.com/chialab/dna/commit/9a894617100b76bbc1726c8f751e1168b83bee52))

## [3.10.1](https://github.com/chialab/dna/compare/v3.10.0...v3.10.1) (2021-09-29)

### Bug Fixes

- add jsdom typings dependency ([f848bc8](https://github.com/chialab/dna/commit/f848bc8544b09767d73cc3333a571530f970f427))

# [3.10.0](https://github.com/chialab/dna/compare/v3.9.0...v3.10.0) (2021-09-28)

# [3.9.0](https://github.com/chialab/dna/compare/v3.8.1...v3.9.0) (2021-09-23)

## [3.8.1](https://github.com/chialab/dna/compare/v3.8.0...v3.8.1) (2021-09-21)

### Bug Fixes

- improve parseDOM performance by defining a DOMParse component function ([8896ad2](https://github.com/chialab/dna/commit/8896ad201b49f7062bc2ec34611520624df5acaa))

# [3.8.0](https://github.com/chialab/dna/compare/v3.7.0...v3.8.0) (2021-09-01)

### Bug Fixes

- jsx builtin extension ([90821ba](https://github.com/chialab/dna/commit/90821ba80125e914875d6d218b066cea84ab7539))
- jsx typings for custom elements attributes ([4db9842](https://github.com/chialab/dna/commit/4db98428e52f828113b8a326c5de0a34316d03a3))

# [3.7.0](https://github.com/chialab/dna/compare/v3.6.1...v3.7.0) (2021-08-30)

### Bug Fixes

- correctly merge vproperties ([e8034f7](https://github.com/chialab/dna/commit/e8034f70716a21a25a2ce079169d90cd8d0eb6bf))
- do not use deprecated html dialog element ([0cc6737](https://github.com/chialab/dna/commit/0cc673791ff64e7b10d2d2616a8458216d21d9bd))

### Features

- add event listeners to vproperties ([d36364a](https://github.com/chialab/dna/commit/d36364aa6abfd90cc31c8a268b2032d62a1adb0b))

## [3.6.1](https://github.com/chialab/dna/compare/v3.6.0...v3.6.1) (2021-08-24)

### Bug Fixes

- vstyle and vclasses should accept undefined values ([377279e](https://github.com/chialab/dna/commit/377279ee51a2098320e813be125e3f1caceacb27))

# [3.6.0](https://github.com/chialab/dna/compare/v3.5.0...v3.6.0) (2021-08-24)

### Bug Fixes

- support single child in jsx templates ([2b63d38](https://github.com/chialab/dna/commit/2b63d38bdf88cb05930c016267684b56a98da123))

### Features

- jsx runtime typings ([41e1abe](https://github.com/chialab/dna/commit/41e1abee06bb06242982a2ad869c37dd27989a65))

# [3.5.0](https://github.com/chialab/dna/compare/v3.4.8...v3.5.0) (2021-08-23)

### Bug Fixes

- event typings ([3fc4610](https://github.com/chialab/dna/commit/3fc4610ef3875ab7e09f34ea579f9de13cd3c8d8))
- partial writable ([7e0a6ad](https://github.com/chialab/dna/commit/7e0a6ade79fb4d8c0c56ae63b1a5d4dadfaa9e51))

### Features

- full jsx typescript support ([eb4b6ef](https://github.com/chialab/dna/commit/eb4b6efa0c47a8dd9afe72a0dec86b2b277aaaa3))
- reference nodes in jsx using the ref property ([36a3000](https://github.com/chialab/dna/commit/36a3000a543cda34e1e809bb609572dbb4fef27c))

## [3.4.8](https://github.com/chialab/dna/compare/v3.4.7...v3.4.8) (2021-08-10)

### Bug Fixes

- avoid functions and symbols serialization ([27ed396](https://github.com/chialab/dna/commit/27ed396d0f267b0eff41d57b448bd00140992984))

## [3.4.7](https://github.com/chialab/dna/compare/v3.4.6...v3.4.7) (2021-08-09)

### Bug Fixes

- context of listeners with target ([7c6c5a2](https://github.com/chialab/dna/commit/7c6c5a267da662116cae0a6993d755d4bb6c9f99))
- typyings ([7842ddb](https://github.com/chialab/dna/commit/7842ddba9e18663de94943254d0db028ff2003b9))

## [3.4.6](https://github.com/chialab/dna/compare/v3.4.5...v3.4.6) (2021-07-16)

### Bug Fixes

- from attribute context in render ([080da1f](https://github.com/chialab/dna/commit/080da1f7385060b9e9016bb1972259899087a81b))

## [3.4.5](https://github.com/chialab/dna/compare/v3.4.4...v3.4.5) (2021-07-08)

### Bug Fixes

- check property descriptor before set ([d3ff1d4](https://github.com/chialab/dna/commit/d3ff1d44fd2e6dc34840c2750cfd7dda6a3aca5c))

## [3.4.4](https://github.com/chialab/dna/compare/v3.4.3...v3.4.4) (2021-07-07)

### Bug Fixes

- babel legacy decorator ([daa7d35](https://github.com/chialab/dna/commit/daa7d35881fb944cb8503526c5a55f2dccdccb44))
