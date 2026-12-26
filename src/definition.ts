import type { BehaviorOptions } from './behaviors';
import type { ComponentConstructor, ComponentInstance } from './Component';
import type { Listener } from './events';
import { defineProperty, hasOwn, plainObject } from './helpers';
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
 * Every collection is created by the first decorator that needs it.
 */
export interface Metadata {
    properties?: Map<PropertyKey, PropertyDeclaration>;
    observers?: Set<[PropertyKey, PropertyKey | PropertyObserver]>;
    listeners?: Set<[PropertyKey, string, string | null, AddEventListenerOptions]>;
    events?: Set<[PropertyKey, string]>;
    behaviors?: Map<PropertyKey, BehaviorOptions>;
}

/**
 * What a component sets up in its instances, collected from its class and from the base ones.
 * Every collection is created when something is added to it.
 */
export interface Definition<T extends ComponentInstance = ComponentInstance> {
    /**
     * The properties, by name.
     */
    properties?: PropertiesOf<T>;
    /**
     * The observers of the properties, by property name.
     */
    observers?: ObserversOf<T>;
    /**
     * The delegated event listeners.
     */
    listeners?: Listener[];
    /**
     * The options of the decorated behaviors by field name, in order of connection.
     */
    behaviors?: Map<PropertyKey, BehaviorOptions>;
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
            value: plainObject<Metadata>(),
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
        // hot module replacement deletes it from the prototypes of the replaced classes
        configurable: true,
        value: plainObject<Definition>(),
    });
};

/**
 * Get the definition of a component.
 * It is the one used to set up new instances: a collection is missing if the component does not declare anything for it.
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
