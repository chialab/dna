import type { BehaviorOptions } from './behaviors';
import type { ComponentConstructor, ComponentInstance } from './Component';
import type { Listener } from './events';
import { defineProperty, hasOwn } from './helpers';
import type { ObserversOf, PropertiesOf, PropertyDeclaration, PropertyObserver } from './property';

/**
 * A symbol for what the decorators declare on a class.
 */
const METADATA_SYMBOL: unique symbol = Symbol();

/**
 * A symbol for the definition of a component.
 */
const DEFINITION_SYMBOL: unique symbol = Symbol();

/**
 * What the decorators declare on a class, without its base classes.
 */
export interface Metadata {
    properties: Map<PropertyKey, PropertyDeclaration>;
    observers: Set<[PropertyKey, PropertyKey | PropertyObserver]>;
    listeners: Set<[PropertyKey, string, string | null, AddEventListenerOptions]>;
    events: Set<[PropertyKey, string]>;
    behaviors: Map<PropertyKey, BehaviorOptions>;
}

/**
 * What a component sets up in its instances, collected from its class and from the base ones.
 */
export interface Definition<T extends ComponentInstance = ComponentInstance> {
    properties: PropertiesOf<T>;
    observers: ObserversOf<T>;
    listeners: Listener[];
    behaviors: Map<PropertyKey, BehaviorOptions>;
}

/**
 * Get (or create) the metadata of a class.
 * @param target The prototype of the class, or the metadata object of the standard decorators.
 * @returns The metadata of the class.
 */
export const ensureMetadata = (target: object): Metadata => {
    // both the prototypes and the metadata objects inherit from the ones of the base class
    if (!hasOwn.call(target, METADATA_SYMBOL)) {
        defineProperty(target, METADATA_SYMBOL, {
            value: {
                properties: new Map(),
                observers: new Set(),
                listeners: new Set(),
                events: new Set(),
                behaviors: new Map(),
            } satisfies Metadata,
        });
    }
    return (target as { [METADATA_SYMBOL]: Metadata })[METADATA_SYMBOL];
};

/**
 * Get the metadata of a class.
 * @param ctr The component constructor.
 * @returns The metadata of the class, if it has been decorated.
 */
export const getMetadata = <T extends ComponentInstance, C extends ComponentConstructor<T>>(
    ctr: C
): Metadata | undefined => {
    const target = (hasOwn.call(ctr, Symbol.metadata) ? ctr[Symbol.metadata] : ctr.prototype) as {
        [METADATA_SYMBOL]?: Metadata;
    } | null;
    return target && hasOwn.call(target, METADATA_SYMBOL) ? target[METADATA_SYMBOL] : undefined;
};

/**
 * Create the definition of a component.
 * Every component has its own, so that it never shares the one of the base component.
 * @param prototype The component prototype.
 */
export const createDefinition = (prototype: object): void => {
    defineProperty(prototype, DEFINITION_SYMBOL, {
        value: {
            properties: {} as Definition['properties'],
            observers: {} as Definition['observers'],
            listeners: [],
            behaviors: new Map(),
        } satisfies Definition,
    });
};

/**
 * Get the definition of a component.
 * @param prototype The component prototype, or an instance.
 * @returns The definition of the component.
 * @throws If the component has not been finalized.
 */
export const getDefinition = <T extends ComponentInstance>(prototype: T): Definition<T> => {
    const definition = (prototype as T & { [DEFINITION_SYMBOL]?: Definition<T> })[DEFINITION_SYMBOL];
    if (!definition) {
        throw new Error('Component has not been finalized');
    }
    return definition;
};
