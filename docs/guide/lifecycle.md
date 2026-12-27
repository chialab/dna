# Lifecycle

DNA components follow the Custom Element lifecycle specification, with the addition of the `propertyChangedCallback` and `render` methods. The complete list of methods is:

## `initialize`

The initialize method is invoked at the end of the final constructor. It initializes initial property values and observers, as well as listeners.

```ts
import { Component, customElement } from '@chialab/dna';
import './MyToc';

@customElement('my-article')
export class MyArticle extends Component {
	toc = new MyToc();

	initialize() {
		super.initialize();
		this.toc.observe('active', (oldValue, newValue) => {
			this.scrollToSelector(newValue);
		});
	}

	scrollToSelector(selector: string) {
		// ...
	}
}
```

## `connectedCallback`

From [MDN](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_custom_elements#Using_the_lifecycle_callbacks):

> Invoked each time the custom element is appended into a document-connected element. This will happen each time the node is moved, and may happen before the element's contents have been fully parsed. `connectedCallback` may be called once your element is no longer connected, use `Node.isConnected` to make sure.

```ts
import { Component, customElement } from '@chialab/dna';

@customElement('my-article')
export class MyArticle extends Component {
	parentSection: HTMLElement | null = null;

	connectedCallback() {
		super.connectedCallback();
		this.parentSection = this.closest('section');
	}
}
```

The children are rendered and the [behaviors](./behaviors.md) are connected by `super.connectedCallback()`.

## `disconnectedCallback`

From [MDN](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_custom_elements#Using_the_lifecycle_callbacks):

> Invoked each time the custom element is disconnected from the document's DOM.

The [behaviors](./behaviors.md) are disconnected and the rendered nodes are removed by `super.disconnectedCallback()`.

```ts
import { Component, customElement } from '@chialab/dna';

@customElement('my-article')
export class MyArticle extends Component {
	parentSection: HTMLElement | null = null;

	disconnectedCallback() {
		super.disconnectedCallback();
		this.parentSection = null;
	}
}
```

## `attributeChangedCallback`

From [MDN](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_custom_elements#Using_the_lifecycle_callbacks):

> Invoked each time one of the custom element's attributes is added, removed, or changed.

The method receives the attribute name as first argument, as well as the new value and the previous value (default `null`).

```ts
import { Component, customElement } from '@chialab/dna';

@customElement('my-article')
export class MyArticle extends Component {
	static get observedAttributes() {
		return ['tabindex', ...super.observedAttributes];
	}

	attributeChangedCallback(attributeName: string, oldValue: string | null, newValue: string | null) {
		switch (attributeName) {
			case 'tabindex':
				if (oldValue === '-1') {
					this.style.opacity = '0.5';
				} else {
					this.style.opacity = '1';
				}
				break;
			default:
				super.attributeChangedCallback(attributeName, oldValue, newValue);
		}
	}
}
```

## `propertyChangedCallback`

This method is very similar to `attributeChangedCallback` and it is invoked each time one of the element's property is changed.

The signature is equivalent too: it receives the property name as first argument, as well as the new value and the previous value (default `undefined`).

## `stateChangedCallback`

The same of `propertyChangedCallback`, but for state properties.

## `childListChangedCallback`

This method is invoked each time the component's children are changed.
The nodes rendered together by a template are a single change: the method is invoked once, after all of them have been added, moved or removed.

The first time, it is invoked by `connectedCallback`, before the first render. The properties set by the attributes are already available, both when the component is created by code and when it is written in the HTML of the page.

## `render`

This method is invoked each time the component should be rendered. It returns a template that will be rendered in the component's realm.

```tsx
import { Component, customElement } from '@chialab/dna';

@customElement('my-article')
export class MyArticle extends Component {
	render() {
		return (
			<article>
				<h1>{this.title}</h1>
				<slot></slot>
				<time>{this.lastUpdate}</time>
			</article>
		);
	}
}
```

## `updatedCallback`

This method is invoked each time the component is updated and re-rendered.

```ts
import { Component, customElement } from '@chialab/dna';

@customElement('my-article')
export class MyArticle extends Component {
	updatedCallback() {
		super.updatedCallback();
		this.landmarks = this.querySelectorAll('h1, h2, h3, h4, h5, h6');
	}
}
```

## `shouldUpdate`

This method is invoked each time a property or state property is changed. It returns a boolean value that indicates if the component should be updated or not. By default, it returns `true`.

```ts
import { Component, customElement, property } from '@chialab/dna';

@customElement('my-article')
export class MyArticle extends Component {
	@property({ type: Date })
	lastUpdate = new Date();

	shouldUpdate(property, oldValue, newValue) {
		if (property === 'lastUpdate') {
			return newValue.valueOf() !== oldValue.valueOf();
		}
		return super.shouldUpdate(property, oldValue, newValue);
	}
}
```

## `requestUpdate`

This method is invoked each time a property or state property is changed and the component needs a re-render. If a re-render is already scheduled, the method does nothing.

```ts
import { Component, customElement, listen } from '@chialab/dna';

@customElement('my-article')
export class MyArticle extends Component {
	@listen('click', 'button')
	showMore() {
		this.parentSection.style.overflow = 'visible';
		this.requestUpdate();
	}
}
```

## `forceUpdate`

This method is invoked each time a property or state property is changed and the component should perform a re-render.

If the `render` method throws, the error reaches whoever requested the update and `updatedCallback` is not invoked. The component is rendered again at the next update.

## `ready`

A read-only property that is `true` while the component is connected and updates when its properties change: from `super.connectedCallback()`, just before the first render, to `super.disconnectedCallback()`.

It is not the same as `isConnected`. When the component is written in the HTML of the page, the browser puts it in the document, then reads its attributes, and only after calls `connectedCallback`. While the attributes are read `isConnected` is already `true`, and `ready` is still `false`.

Use it in an observer when `connectedCallback` handles the initial state, so that it is not handled twice:

```ts
import { Component, customElement, observe, property } from '@chialab/dna';

@customElement('my-popup')
export class MyPopup extends Component {
	@property({ type: Boolean })
	open = false;

	connectedCallback() {
		super.connectedCallback();
		if (this.open) {
			this.dispatchEvent('open');
		}
	}

	@observe('open')
	onOpenChange() {
		if (this.ready) {
			this.dispatchEvent(this.open ? 'open' : 'close');
		}
	}
}
```

Call `super.connectedCallback()` first: before it, `ready` is `false`. When the page is hydrated, it becomes `true` once the hydration is complete.

## `rendering`

A read-only property that is `true` while the component is rendering: from the call of the `render` method until its result has been written to the DOM. It is already `false` when `updatedCallback` is invoked.

Use it to ignore the events that the render itself dispatches, for example when a child component notifies a value that it received from the template:

```ts
import { Component, customElement, listen } from '@chialab/dna';

@customElement('my-form')
export class MyForm extends Component {
	@listen('change', 'my-field')
	onFieldChange(event) {
		if (this.rendering) {
			return;
		}
		this.save(event.target.value);
	}
}
```

Events dispatched after the render, for example in a promise or in a mutation observer, find it `false`.
