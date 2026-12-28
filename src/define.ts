import { defineBehaviors } from './behaviors';
import { type ComponentConstructor, type ComponentInstance, isComponentConstructor, isInitialized } from './Component';
import { createDefinition } from './definition';
import { decoratedEvents, decoratedListeners, defineListener, type EventHandler, staticListeners } from './events';
import { defineProperty as _defineProperty, type ClassDescriptor, getPrototypeOf, hasOwn } from './helpers';
import {
    decoratedObservers,
    decoratedPropertiesDeclarations,
    defineObserver,
    defineProperty,
    type PropertyDeclaration,
    staticPropertiesDeclarations,
} from './property';

/**
 * Finalize a component constructor.
 * @param name The name of the custom element.
 * @param ctr The component class to define.
 * @param options The custom element options.
 * @returns The decorated component class.
 * @throws If the name has already been registered.
 * @throws An error if the component is already defined.
 */
function finalize<T extends ComponentInstance, C extends ComponentConstructor<T>>(
    name: string,
    ctr: C,
    options?: ElementDefinitionOptions
) {
    class Component extends (ctr as ComponentConstructor) {
        constructor(node?: HTMLElement) {
            super(node);
            if (new.target === Component && !isInitialized(this)) {
                this.initialize();
            }
        }
    }

    try {
        if (ctr.name) {
            _defineProperty(Component, 'name', {
                writable: false,
                configurable: false,
                value: ctr.name,
            });
        }
        if (hasOwn.call(ctr, Symbol.metadata)) {
            // ensure metadata is inherited
            _defineProperty(Component, Symbol.metadata, {
                writable: false,
                configurable: true,
                value: ctr[Symbol.metadata],
            });
        }
        _defineProperty(Component, 'tagName', {
            writable: false,
            configurable: false,
            value: options?.extends || name,
        });
        createDefinition(Component.prototype);
        _defineProperty(Component.prototype, 'is', {
            configurable: false,
            get: () => name,
            set: () => {
                // do nothing, the is property is read-only, but no errors will be thrown
            },
        });
    } catch {
        throw new Error(
            'The registry already contains an entry with the constructor (or is otherwise already defined)'
        );
    }

    return Component as C;
}

/**
 * The position of the global styles in the document head.
 */
let stylePosition: Comment | null = null;

/**
 * The `<style>` elements created for the global styles.
 */
const styleElements = new Map<string | CSSStyleSheet, HTMLStyleElement>();

/**
 * The stylesheets adopted by the document for the global styles, where the page blocks the `<style>` elements.
 */
const adoptedSheets = new Map<string | CSSStyleSheet, CSSStyleSheet>();

/**
 * The Content Security Policy of the page blocks the `<style>` elements.
 */
let inlineStylesBlocked = false;

/**
 * Get the CSS text of a global style.
 * @param entry The CSS string or the stylesheet.
 * @returns The CSS text.
 */
const getStyleText = (entry: string | CSSStyleSheet): string =>
    typeof entry === 'string'
        ? entry
        : Array.from(entry.cssRules ?? [])
              .map((rule) => rule.cssText)
              .join('\n');

/**
 * Insert a global style in the document head, before the styles of the page.
 * @param entry The CSS string or the stylesheet.
 * @returns The `<style>` element, or `null` if the page blocks it.
 */
const insertStyleElement = (entry: string | CSSStyleSheet): HTMLStyleElement | null => {
    if (!stylePosition) {
        stylePosition = document.createComment('dna');
        document.head.prepend(stylePosition);
    }

    let style = styleElements.get(entry);
    if (!style) {
        style = document.createElement('style');
        style.textContent = getStyleText(entry);
    }
    if (!style.isConnected) {
        document.head.insertBefore(style, stylePosition);
        if (!style.sheet && document.adoptedStyleSheets) {
            style.remove();
            return null;
        }
    }
    styleElements.set(entry, style);

    return style;
};

/**
 * Add a global style to the stylesheets adopted by the document, which are not subject to `style-src`.
 * They follow the styles of the page in the cascade, so they are used only where `<style>` elements are blocked.
 * @param entry The CSS string or the stylesheet.
 */
const adoptStyleSheet = (entry: string | CSSStyleSheet) => {
    let sheet = adoptedSheets.get(entry);
    if (!sheet) {
        sheet = new CSSStyleSheet();
        sheet.replaceSync(getStyleText(entry));
        adoptedSheets.set(entry, sheet);
    }
    if (!document.adoptedStyleSheets.includes(sheet)) {
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
};

/**
 * Define a component class.
 * @param name The name of the custom element.
 * @param ctr The component class to define.
 * @param options The custom element options.
 * @returns The decorated component class.
 * @throws If the name has already been registered.
 * @throws An error if the component is already defined.
 */
export function define<T extends ComponentInstance, C extends ComponentConstructor<T>>(
    name: string,
    ctr: C,
    options?: ElementDefinitionOptions,
    finalizeConstructor = true
) {
    const handled = new Set<string>();
    const handledMetadata = new Set<object>();
    const Component = finalizeConstructor ? finalize(name, ctr, options) : ctr;
    const prototype = Component.prototype as T;
    let currentCtr = Component;
    while (isComponentConstructor(currentCtr)) {
        for (const [propertyKey, declaration] of staticPropertiesDeclarations(currentCtr)) {
            if (handled.has(propertyKey)) {
                continue;
            }
            defineProperty(
                prototype,
                propertyKey,
                declaration as PropertyDeclaration<T[typeof propertyKey]>,
                undefined,
                true
            );
            handled.add(propertyKey);
        }

        for (const [propertyKey, declaration] of decoratedPropertiesDeclarations(currentCtr)) {
            if (handled.has(propertyKey)) {
                continue;
            }
            defineProperty(prototype, propertyKey, declaration as PropertyDeclaration<T[typeof propertyKey]>);
            handled.add(propertyKey);
        }

        for (const [propertyKey, eventName] of decoratedEvents(currentCtr)) {
            const key: unique symbol = Symbol();
            _defineProperty(prototype, propertyKey, {
                configurable: true,
                get(this: Element & { [key]?: EventHandler }) {
                    return this[key] ?? null;
                },
                set(this: Element & { [key]?: EventHandler }, value: EventHandler) {
                    const actualListener = this[key];
                    this[key] = value;
                    if (actualListener) {
                        this.removeEventListener(eventName, actualListener);
                    }
                    if (value) {
                        this.addEventListener(eventName, value);
                    }
                },
            });
        }

        for (const [event, selector, callback, options] of staticListeners(currentCtr)) {
            defineListener(prototype, event, selector, callback, options);
        }

        // a finalized class has the same metadata object of the class it extends: its decorators must be handled once
        const metadata = hasOwn.call(currentCtr, Symbol.metadata) ? currentCtr[Symbol.metadata] : null;
        if (!metadata || !handledMetadata.has(metadata)) {
            for (const [event, selector, callback, options] of decoratedListeners(currentCtr)) {
                defineListener(prototype, event, selector, callback, options);
            }

            for (const [propertyKey, observer] of decoratedObservers(currentCtr)) {
                defineObserver(prototype, propertyKey, observer);
            }
        }
        if (metadata) {
            handledMetadata.add(metadata);
        }

        defineBehaviors(prototype, currentCtr);

        currentCtr = getPrototypeOf(currentCtr);
    }

    const styles: HTMLStyleElement[] = [];
    if (typeof document !== 'undefined' && Component.globalStyles) {
        const entries = Array.isArray(Component.globalStyles) ? Component.globalStyles : [Component.globalStyles];
        for (const entry of entries) {
            const style = inlineStylesBlocked ? null : insertStyleElement(entry);
            if (style) {
                styles.push(style);
            } else {
                inlineStylesBlocked = true;
                adoptStyleSheet(entry);
            }
        }
    }
    _defineProperty(Component, 'adoptedStyles', {
        writable: false,
        configurable: true,
        value: Object.freeze(styles),
    });
    if (typeof customElements !== 'undefined') {
        customElements.define(name, Component, options);
    }

    return Component as C;
}

/**
 * Decorate and define a component class.
 * @param name The name of the custom element.
 * @param options The custom element options.
 * @returns The decorated component class.
 */
export const customElement =
    (name: string, options?: ElementDefinitionOptions) =>
    // biome-ignore lint/suspicious/noExplicitAny: TypeScript complains about return type because we handle babel output
    <T extends ComponentConstructor>(classOrDescriptor: T, context?: ClassDecoratorContext): any => {
        if (typeof context === 'object') {
            // standard decorator
            if (context.kind !== 'class') {
                throw new TypeError('The @customElement decorator can be used only on classes');
            }
            const ctr = finalize(name, classOrDescriptor, options);
            context.addInitializer(() => {
                define(name, ctr, options, false);
            });
            return ctr;
        }

        if (typeof classOrDescriptor === 'function') {
            // typescript
            return define(name, classOrDescriptor, options);
        }

        // spec 2
        const { kind, elements } = classOrDescriptor as ClassDescriptor<T, unknown>;
        return {
            kind,
            elements,
            finisher(ctr: T) {
                return define(name, ctr, options);
            },
        };
    };
