import type { Behavior, BehaviorOptions } from './behaviors';
import type { DelegatedEventCallback, EventByName, EventName, ListenerConfig } from './events';
import type { Template as JSXTemplate } from './JSX';
import type { PropertyConfig, PropertyObserver } from './property';
import type { Realm } from './Realm';

/**
 * The instance members that DNA adds to every component, whatever native element it extends.
 */
export interface ComponentMembers {
    /**
     * The defined component name.
     * For autonomous custom elements, this is the tag name.
     */
    readonly is: string;

    /**
     * A list of slot nodes.
     */
    readonly slotChildNodes: Node[];

    /**
     * The realm instance of the component.
     */
    readonly realm: Realm;

    /**
     * Whether the component is ready: it has been connected, and it updates when its properties change.
     * It is false while the attributes in the HTML of the page are read, before `connectedCallback`.
     */
    readonly ready: boolean;

    /**
     * Whether the component is rendering.
     * It is true from the call of the `render` method until its result has been written to the DOM.
     */
    readonly rendering: boolean;

    /**
     * Get slotted nodes by slot name.
     * @param name The name of the slot.
     * @returns A list of nodes.
     */
    childNodesBySlot(name?: string | null): Node[];

    /**
     * The callback for initialized components.
     * It runs once when the component is created, at the end of the constructor.
     */
    initialize(): void;

    /**
     * Invoked each time the element is appended into a document-connected element.
     * This will happen each time the node is moved, and may happen before the element's contents have been fully parsed.
     */
    connectedCallback(): void;

    /**
     * Invoked each time the element is disconnected from the document's DOM.
     */
    disconnectedCallback(): void;

    /**
     * Invoked each time one of the elements's attributes is added, removed, or changed.
     *
     * @param attributeName The name of the updated attribute.
     * @param oldValue The previous value of the attribute.
     * @param newValue The new value for the attribute (null if removed).
     * @param namespace Attribute namespace.
     */
    attributeChangedCallback(
        attrName: string,
        oldValue: null | string,
        newValue: null | string,
        namespace?: null | string
    ): void;

    /**
     * Invoked each time one of a Component's state property is setted, removed, or changed.
     *
     * @param propertyName The name of the changed property.
     * @param oldValue The previous value of the property.
     * @param newValue The new value for the property (undefined if removed).
     */
    stateChangedCallback<P extends keyof this>(propertyName: P, oldValue: this[P] | undefined, newValue: this[P]): void;

    /**
     * Invoked each time the component has been updated.
     */
    updatedCallback(): void;

    /**
     * Invoked each time the component child list is changed.
     */
    childListChangedCallback(): void;

    /**
     * Invoked each time one of a Component's property is setted, removed, or changed.
     *
     * @param propertyName The name of the changed property.
     * @param oldValue The previous value of the property.
     * @param newValue The new value for the property (undefined if removed).
     */
    propertyChangedCallback<P extends keyof this>(
        propertyName: P,
        oldValue: this[P] | undefined,
        newValue: this[P]
    ): void;

    /**
     * Get the inner value of a property.
     * This is an helper method for properties getters and setters.
     * @param propertyName The name of the property to get.
     * @returns The inner value of the property.
     */
    getInnerPropertyValue<P extends keyof this>(propertyName: P): this[P];

    /**
     * Set the inner value of a property.
     * This is an helper method for properties getters and setters.
     * @param propertyName The name of the property to get.
     * @param value The inner value to set.
     */
    setInnerPropertyValue<P extends keyof this>(propertyName: P, value: this[P]): void;

    /**
     * Observe a Component Property.
     *
     * @param propertyName The name of the Property to observe
     * @param observer The callback function
     */
    observe<P extends keyof this>(propertyName: P, observer: PropertyObserver<this[P]>): void;

    /**
     * Unobserve a Component Property.
     *
     * @param propertyName The name of the Property to unobserve
     * @param observer The callback function to remove
     */
    unobserve<P extends keyof this>(propertyName: P, observer: PropertyObserver<this[P]>): void;

    /**
     * Add a listener for an event of the component.
     * The type of the event comes from the `on…` property of the component, or from the native events.
     *
     * @param type The name of the event.
     * @param listener The callback to trigger when the event is fired.
     * @param options The options of the listener.
     */
    addEventListener<K extends EventName<this>>(
        type: K,
        // biome-ignore lint/suspicious/noExplicitAny: Event listeners can return any type.
        listener: (this: this, event: EventByName<this, K>) => any,
        options?: boolean | AddEventListenerOptions
    ): void;
    addEventListener<K extends keyof HTMLElementEventMap>(
        type: K,
        // biome-ignore lint/suspicious/noExplicitAny: Event listeners can return any type.
        listener: (this: HTMLElement, event: HTMLElementEventMap[K]) => any,
        options?: boolean | AddEventListenerOptions
    ): void;
    addEventListener(
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions
    ): void;

    /**
     * Remove a listener added with `addEventListener`.
     *
     * @param type The name of the event.
     * @param listener The callback to remove.
     * @param options The options of the listener.
     */
    removeEventListener<K extends EventName<this>>(
        type: K,
        // biome-ignore lint/suspicious/noExplicitAny: Event listeners can return any type.
        listener: (this: this, event: EventByName<this, K>) => any,
        options?: boolean | EventListenerOptions
    ): void;
    removeEventListener<K extends keyof HTMLElementEventMap>(
        type: K,
        // biome-ignore lint/suspicious/noExplicitAny: Event listeners can return any type.
        listener: (this: HTMLElement, event: HTMLElementEventMap[K]) => any,
        options?: boolean | EventListenerOptions
    ): void;
    removeEventListener(
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | EventListenerOptions
    ): void;

    /**
     * Dispatch a custom Event.
     *
     * @param event The event to dispatch or the name of the synthetic event to create.
     * @param detail Detail object of the event.
     * @param bubbles Should the event bubble.
     * @param cancelable Should the event be cancelable.
     * @param composed Is the event composed.
     */
    dispatchEvent(event: Event): boolean;
    dispatchEvent(
        event: string,
        detail?: CustomEventInit['detail'],
        bubbles?: boolean,
        cancelable?: boolean,
        composed?: boolean
    ): boolean;

    /**
     * Dispatch an async custom Event.
     *
     * @param event The event to dispatch or the name of the synthetic event to create.
     * @param detail Detail object of the event.
     * @param bubbles Should the event bubble.
     * @param cancelable Should the event be cancelable.
     * @param composed Is the event composed.
     */
    // biome-ignore lint/suspicious/noExplicitAny: We really need to return an array of any, as the event listeners can return anything.
    dispatchAsyncEvent(event: Event): Promise<any[]>;
    dispatchAsyncEvent(
        event: string,
        detail?: CustomEventInit['detail'],
        bubbles?: boolean,
        cancelable?: boolean,
        composed?: boolean
        // biome-ignore lint/suspicious/noExplicitAny: We really need to return an array of any, as the event listeners can return anything.
    ): Promise<any[]>;

    /**
     * Delegate an Event listener.
     *
     * @param eventName The event name to listen
     * @param selector The selector to delegate
     * @param callback The callback to trigger when an Event matches the delegation
     */
    delegateEventListener(
        event: string,
        selector: string | null,
        callback: DelegatedEventCallback,
        options?: AddEventListenerOptions
    ): void;

    /**
     * Remove an Event delegation.
     *
     * @param eventName The Event name to undelegate
     * @param selector The selector to undelegate
     * @param callback The callback to remove
     */
    undelegateEventListener(event: string, selector: string | null, callback: DelegatedEventCallback): void;

    /**
     * Bind a behavior to the lifecycle of the component.
     * It is connected after the first render, each time the component is connected, and disconnected with it.
     *
     * @param behavior The behavior to bind.
     * @param options The binding options.
     * @returns The behavior.
     */
    addBehavior<B extends Behavior>(behavior: B, options?: BehaviorOptions<this & HTMLElement & ComponentMembers>): B;

    /**
     * Disconnect a behavior and unbind it from the component.
     *
     * @param behavior The behavior to unbind.
     */
    removeBehavior(behavior: Behavior): void;

    /**
     * Render method of the Component.
     *
     * @returns The instances of the rendered Components and/or Nodes
     */
    render(): JSXTemplate | undefined;

    /**
     * Check if the component should update.
     *
     * @param propertyName The name of the changed property.
     * @param oldValue The previous value of the property.
     * @param newValue The new value for the property (undefined if removed).
     * @returns True if the component should update.
     */
    shouldUpdate<P extends keyof this>(propertyName: P, oldValue: this[P] | undefined, newValue: this[P]): boolean;

    /**
     * Request an element to re-render.
     *
     * @returns True if a re-render has been triggered.
     */
    requestUpdate(): boolean;

    /**
     * Force an element to re-render.
     */
    forceUpdate(): void;

    /**
     * Start collecting updates.
     */
    collectUpdatesStart(): void;

    /**
     * Stop collecting updates and run a single re-render, if needed.
     * @returns True if a re-render has been triggered.
     */
    collectUpdatesEnd(): boolean;

    /**
     * Assign properties to the component.
     * It runs a single re-render after the assignment.
     * @param props The properties to assign.
     * @returns The component instance.
     */
    assign(props: object): this;

    /**
     * Generate a unique ID for the component instance.
     * @param suffixex A list of suffixes to append to the generated ID.
     * @return A unique identifier string.
     * @deprecated Use `getComposedId` instead.
     */
    getUniqueId(...suffixex: string[]): string;

    /**
     * Compose an ID with the `id` of the component, or with a generated one when the component does not have it.
     * @param suffixes A list of suffixes to append to the ID.
     * @returns The `id` of the component, or the generated one, followed by the suffixes.
     */
    getComposedId(...suffixes: string[]): string;
}

/**
 * The static members and the constructor shared by every component.
 */
export interface ComponentStatics {
    /**
     * The tag name of the extended builtin element.
     */
    readonly tagName?: string;

    /**
     * An array containing the names of the attributes to observe.
     */
    readonly observedAttributes?: string[];

    /**
     * Component global stylesheets.
     */
    readonly globalStyles?: string | CSSStyleSheet | (CSSStyleSheet | string)[];

    /**
     * The `<style>` elements created in the document head for the global styles of the component,
     * in the order of the `globalStyles` entries. It is set when the component is defined.
     */
    readonly adoptedStyles: readonly HTMLStyleElement[];

    /**
     * Define component properties.
     */
    readonly properties?: {
        [key: string]: PropertyConfig;
    };

    /**
     * Define component listeners.
     */
    readonly listeners?: {
        [key: string]: ListenerConfig;
    };

    /**
     * Create a new Component instance.
     * @param node Instantiate the element using the given node instead of creating a new one.
     * @param properties A set of initial properties for the element.
     */
    // We cannot infer component properties from the base class
    // The members come first: the overloads of `addEventListener` must win over the native ones
    new <T extends HTMLElement>(node?: T): ComponentMembers & T;
}

/**
 * The base of the classes in the `HTML` namespace: it adds the component members to a native element.
 * It exists only as a type, the classes are created at runtime by the `HTML` proxy.
 */
declare const Builtin: ComponentStatics;

export declare namespace HTML {
    export class Element extends Builtin<globalThis.HTMLElement> {}
    export class Anchor extends Builtin<globalThis.HTMLAnchorElement> {}
    export class Area extends Builtin<globalThis.HTMLAreaElement> {}
    export class Audio extends Builtin<globalThis.HTMLAudioElement> {}
    export class Base extends Builtin<globalThis.HTMLBaseElement> {}
    export class Quote extends Builtin<globalThis.HTMLQuoteElement> {}
    export class Body extends Builtin<globalThis.HTMLBodyElement> {}
    export class BR extends Builtin<globalThis.HTMLBRElement> {}
    export class Button extends Builtin<globalThis.HTMLButtonElement> {}
    export class Canvas extends Builtin<globalThis.HTMLCanvasElement> {}
    export class TableCaption extends Builtin<globalThis.HTMLTableCaptionElement> {}
    export class TableCol extends Builtin<globalThis.HTMLTableColElement> {}
    export class Data extends Builtin<globalThis.HTMLDataElement> {}
    export class DataList extends Builtin<globalThis.HTMLDataListElement> {}
    export class Mod extends Builtin<globalThis.HTMLModElement> {}
    export class Details extends Builtin<globalThis.HTMLDetailsElement> {}
    export class Dialog extends Builtin<globalThis.HTMLDialogElement> {}
    export class Directory extends Builtin<globalThis.HTMLDirectoryElement> {}
    export class Div extends Builtin<globalThis.HTMLDivElement> {}
    export class DList extends Builtin<globalThis.HTMLDListElement> {}
    export class Embed extends Builtin<globalThis.HTMLEmbedElement> {}
    export class FieldSet extends Builtin<globalThis.HTMLFieldSetElement> {}
    export class Font extends Builtin<globalThis.HTMLFontElement> {}
    export class Form extends Builtin<globalThis.HTMLFormElement> {}
    export class Frame extends Builtin<globalThis.HTMLFrameElement> {}
    export class FrameSet extends Builtin<globalThis.HTMLFrameSetElement> {}
    export class Heading extends Builtin<globalThis.HTMLHeadingElement> {}
    export class Head extends Builtin<globalThis.HTMLHeadElement> {}
    export class HR extends Builtin<globalThis.HTMLHRElement> {}
    export class IFrame extends Builtin<globalThis.HTMLIFrameElement> {}
    export class Image extends Builtin<globalThis.HTMLImageElement> {}
    export class Input extends Builtin<globalThis.HTMLInputElement> {}
    export class Label extends Builtin<globalThis.HTMLLabelElement> {}
    export class Legend extends Builtin<globalThis.HTMLLegendElement> {}
    export class LI extends Builtin<globalThis.HTMLLIElement> {}
    export class Link extends Builtin<globalThis.HTMLLinkElement> {}
    // biome-ignore lint/suspicious/noShadowRestrictedNames: For consistency with other elements.
    export class Map extends Builtin<globalThis.HTMLMapElement> {}
    export class Marquee extends Builtin<globalThis.HTMLMarqueeElement> {}
    export class Menu extends Builtin<globalThis.HTMLMenuElement> {}
    export class Meta extends Builtin<globalThis.HTMLMetaElement> {}
    export class Meter extends Builtin<globalThis.HTMLMeterElement> {}
    // biome-ignore lint/suspicious/noShadowRestrictedNames: For consistency with other elements.
    export class Object extends Builtin<globalThis.HTMLObjectElement> {}
    export class OList extends Builtin<globalThis.HTMLOListElement> {}
    export class OptGroup extends Builtin<globalThis.HTMLOptGroupElement> {}
    export class Option extends Builtin<globalThis.HTMLOptionElement> {}
    export class Output extends Builtin<globalThis.HTMLOutputElement> {}
    export class Paragraph extends Builtin<globalThis.HTMLParagraphElement> {}
    export class Param extends Builtin<globalThis.HTMLParamElement> {}
    export class Picture extends Builtin<globalThis.HTMLPictureElement> {}
    export class Pre extends Builtin<globalThis.HTMLPreElement> {}
    export class Progress extends Builtin<globalThis.HTMLProgressElement> {}
    export class Script extends Builtin<globalThis.HTMLScriptElement> {}
    export class Select extends Builtin<globalThis.HTMLSelectElement> {}
    export class Slot extends Builtin<globalThis.HTMLSlotElement> {}
    export class Source extends Builtin<globalThis.HTMLSourceElement> {}
    export class Span extends Builtin<globalThis.HTMLSpanElement> {}
    export class Style extends Builtin<globalThis.HTMLStyleElement> {}
    export class Table extends Builtin<globalThis.HTMLTableElement> {}
    export class TableSection extends Builtin<globalThis.HTMLTableSectionElement> {}
    export class TableCell extends Builtin<globalThis.HTMLTableCellElement> {}
    export class Template extends Builtin<globalThis.HTMLTemplateElement> {}
    export class TextArea extends Builtin<globalThis.HTMLTextAreaElement> {}
    export class Time extends Builtin<globalThis.HTMLTimeElement> {}
    export class Title extends Builtin<globalThis.HTMLTitleElement> {}
    export class TableRow extends Builtin<globalThis.HTMLTableRowElement> {}
    export class Track extends Builtin<globalThis.HTMLTrackElement> {
        static readonly NONE: 0;
        static readonly LOADING: 1;
        static readonly LOADED: 2;
        static readonly ERROR: 3;
    }
    export class UList extends Builtin<globalThis.HTMLUListElement> {}
    export class Video extends Builtin<globalThis.HTMLVideoElement> {}
}
