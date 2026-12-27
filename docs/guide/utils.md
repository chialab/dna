# Utilities

The `@chialab/dna/utils` module has small helpers to work with nodes. It does not load the rest of the library, so it can also be used in code that does not define components, and outside of the browser.

```ts
import { isElement, isHTMLElement, isText } from '@chialab/dna/utils';
```

| Helper          | Type of the node | `true` for                                                                           |
| --------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `isElement`     | `Element`        | The elements of any namespace, also `<svg>` and `<math>`.                            |
| `isHTMLElement` | `HTMLElement`    | The HTML elements, also the ones of another document, where `instanceof` is `false`. |
| `isText`        | `Text`           | The text nodes.                                                                      |

They accept any value and narrow its type, so no cast is needed. For example, `childNodesBySlot` returns the texts too:

```ts
import { Component, customElement } from '@chialab/dna';
import { isHTMLElement } from '@chialab/dna/utils';

@customElement('my-menu')
export class MyMenu extends Component {
	get items(): HTMLElement[] {
		return this.childNodesBySlot().filter(isHTMLElement);
	}
}
```
