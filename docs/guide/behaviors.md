# Behaviors

A component describes its view in the `render` method and its reactions with `listen` and `observe`. Some code does not fit there: moving the focus, dragging, observing the size of an element, closing a panel with a click outside of it. This code is imperative, has resources to release, and is often the same in many components.

A **behavior** is the place for it: an object that adds one interaction to an element, which starts and stops with the component.

## The contract

A behavior is any object with two methods:

```ts
export interface Behavior {
	connect(): unknown;
	disconnect(): unknown;
}
```

- It does **nothing until it is connected**: creating it has no effects.
- `disconnect` **undoes everything** that `connect` did: listeners, observers, timers, attributes.
- It can be **connected again**, because a component can be removed from the page and added back.

A behavior can also have an `update` method, that DNA calls [after every render](#update-after-the-render).

DNA does not provide behaviors, it binds them to the lifecycle. The contract does not depend on DNA, so the same behavior can be used with any element, and libraries that follow it can be used as they are.

## Write a behavior

The recommended form is a function that receives the element and the options. The behavior **reports** what happens with callbacks and leaves to the component the decision of what to change:

```ts
import type { Behavior } from '@chialab/dna';

export interface OutsideClickOptions {
	onOutsideClick(event: Event): void;
}

export function outsideClickBehavior(element: HTMLElement, options: OutsideClickOptions): Behavior {
	const onClick = (event: Event) => {
		if (!event.composedPath().includes(element)) {
			options.onOutsideClick(event);
		}
	};

	return {
		connect() {
			element.ownerDocument.addEventListener('click', onClick, true);
		},
		disconnect() {
			element.ownerDocument.removeEventListener('click', onClick, true);
		},
	};
}
```

It can have other methods and properties, if the component needs them.

## Use it in a component

Declare the behavior in a field with the `behavior` decorator, or add it with the `addBehavior` method if you do not use decorators:

::: code-group

```tsx [@behavior]
import { behavior, Component, customElement, state } from '@chialab/dna';
import { outsideClickBehavior } from './outsideClickBehavior';

@customElement('x-menu')
class Menu extends Component {
	@state({ type: Boolean })
	open = false;

	@behavior()
	outsideClick = outsideClickBehavior(this, {
		onOutsideClick: () => {
			this.open = false;
		},
	});

	render() {
		return (
			<>
				<button
					type="button"
					aria-expanded={this.open ? 'true' : 'false'}
					onclick={() => {
						this.open = !this.open;
					}}>
					Menu
				</button>
				{this.open && (
					<div>
						<slot />
					</div>
				)}
			</>
		);
	}
}
```

```ts [addBehavior]
import { Component, define } from '@chialab/dna';
import { outsideClickBehavior } from './outsideClickBehavior';

const Menu = define(
	'x-menu',
	class Menu extends Component {
		static get properties() {
			return {
				open: { type: Boolean, state: true, defaultValue: false },
			};
		}

		outsideClick = this.addBehavior(
			outsideClickBehavior(this, {
				onOutsideClick: () => {
					this.open = false;
				},
			})
		);
	}
);
```

:::

The behavior only changes the state: the view follows from the render. There is no `connectedCallback` or `disconnectedCallback` to write.

The field must not be private (`#field`): the component has to read it. In TypeScript it can be `protected` or `private`.

## Update after the render

Some behaviors depend on values that change while they are connected: the nodes to observe, the attributes to write on the component. Give them an `update` method, and DNA calls it after every render of the component:

```ts
export function labelBehavior(element: HTMLElement, options: { label(): string }): Behavior {
	const update = () => {
		element.setAttribute('aria-label', options.label());
	};

	return {
		connect: update,
		update,
		disconnect() {
			element.removeAttribute('aria-label');
		},
	};
}
```

- It is called after `updatedCallback`, only while the behavior is connected. It is not called for the render that connects it: `connect` already reads the current values.
- The changes made together with `assign` render once, so they call it once. The properties with `update: false` do not render, and do not call it.
- It runs often: compare the new values with the previous ones, and do nothing if they are the same. As with `updatedCallback`, a change of the state without a condition starts an infinite loop.

For a change that does not render, call `update` on the behavior yourself.

## Connect on a condition

With the `when` option the behavior is connected only while the condition is true:

```ts
@behavior({ when: (host: Menu) => host.open })
outsideClick = outsideClickBehavior(this, { ... });
```

The condition is evaluated when the component is connected, after every change of a property or of a state, also with `update: false`, and after every render, so `requestUpdate` works for the values that are not reactive. The observers have already run, and the view is up to date. Changes made together with `assign`, or while the component is rendering, evaluate it once, at the end.

### Disconnect before the observers

With the `eager` option the behavior is disconnected as soon as a change makes the condition false, **before** the observers and the events of that property, also in the middle of an `assign` or of a render:

```ts
@behavior({ when: (host: Dialog) => host.open, eager: true })
focusTrap = focusTrapBehavior(this, { ... });
```

Use it when who reacts to the change needs the behavior to be already stopped. Here the focus trap gives the focus back before the dialog dispatches its `close` event, so a listener can move the focus elsewhere.

Only the disconnection is brought forward: the behavior is always connected at the end of the update, when the view is up to date. If the condition is false only for a part of an `assign`, the behavior is disconnected and connected again.

### Write a condition

The condition must be fast and without side effects. As with observers, a behavior that changes the state its own condition depends on can start an infinite loop.

::: tip

When a behavior is disconnected during an interaction, such as a drag, it should also report that the interaction has ended. Otherwise the state of the component stays as it was.

:::

## Order

- Behaviors are connected by `super.connectedCallback()`, **after the first render** and its `updatedCallback`, so they can find the rendered nodes. During the hydration, they wait for its end like the render.
- The behaviors of the base class are connected first, then the ones of the derived class, in order of declaration. Those added with `addBehavior` keep the order of the calls.
- When a condition changes, they are connected and disconnected after the render and its `updatedCallback` too, except for the disconnection of the `eager` ones. If `updatedCallback` changes the state, this happens at once for that change, before the rest of the callback runs: change the state last.
- They are disconnected by `super.disconnectedCallback()`, in the **reverse** order and before the rendered nodes are removed.
- When the component is moved in the page, they are disconnected and connected again.

`connect` and `disconnect` are not awaited. If a behavior starts something asynchronous, it must handle a disconnection that happens in the meantime.

If a behavior throws, the others are still connected, updated or disconnected, then the first error is thrown.

## Override a behavior

A derived class can replace a behavior by declaring the field again. Only the new one is bound:

```ts
@customElement('x-context-menu')
class ContextMenu extends Menu {
	outsideClick = outsideClickBehavior(this, {
		onOutsideClick: () => this.cancel(),
	});
}
```

It keeps the position and the options of the base class, unless it uses the decorator again with other options.

::: warning

This works with `@behavior`. A field that calls `addBehavior` binds its behavior as soon as it is initialized, so both the base and the derived one are connected.

:::

Do not call `connect` and `disconnect` on a behavior bound to the component: DNA does not know about these calls. Use `when` instead.

## Add and remove

`addBehavior(behavior, options)` binds a behavior at any time and returns it. If the component is already connected, the behavior is connected at once, or at the end of the render in progress. `removeBehavior(behavior)` disconnects it and unbinds it for good.

Use them when the behavior depends on something that is created later, such as a third-party library:

```ts
async load() {
	const editor = await createEditor(this);
	this.addBehavior(focusWithinBehavior(editor.element, { ... }));
}
```

## When to use a behavior

| Need                                                                    | Use                          |
| ----------------------------------------------------------------------- | ---------------------------- |
| Show a value or a state                                                 | `render`                     |
| React to an event of the component or of its children                   | [`listen`](./events.md)      |
| React to the change of a property                                       | [`observe`](./properties.md) |
| An interaction with resources to release, or useful to other components | A behavior                   |
| Imperative code of a single component, with nothing to release          | A method                     |

A behavior should not write in the nodes rendered by the component: the next render would not know about it. Report the change and let the component update its state.
