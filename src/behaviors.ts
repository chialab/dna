import type { ComponentConstructor, ComponentInstance } from './Component';
import { ensureMetadata, getDefinition, getMetadata } from './definition';
import type { ClassElement, Constructor } from './helpers';

/**
 * An interaction, or any other imperative code, that is bound to the lifecycle of a component.
 * It must do nothing until it is connected, and undo everything it did when it is disconnected.
 * It can be connected again after a disconnection.
 */
export interface Behavior {
    /**
     * Start the behavior: add listeners, observers and other resources.
     */
    connect(): unknown;
    /**
     * Stop the behavior and release its resources.
     */
    disconnect(): unknown;
    /**
     * Read again the values of the component and the rendered nodes.
     * It is called after every render of the component, while the behavior is connected.
     */
    update?(): unknown;
}

/**
 * Options for binding a behavior to a component.
 */
// biome-ignore lint/suspicious/noExplicitAny: The component is known only by who declares the behavior.
export interface BehaviorOptions<T extends ComponentInstance = any> {
    /**
     * The condition to keep the behavior connected while the component is connected.
     * It is evaluated again after every change of the properties and of the state of the component, and after every
     * render: it must be fast and without side effects.
     * @param host The component instance.
     * @returns A truthy value if the behavior should be connected.
     */
    when?(host: T): unknown;
    /**
     * Disconnect the behavior as soon as a change makes the condition false, before the observers and the events of
     * the property, instead of at the end of the update. It is always connected at the end of the update.
     */
    eager?: boolean;
}

/**
 * A behavior bound to a component.
 */
interface Binding {
    behavior: Behavior;
    options: BehaviorOptions;
    active: boolean;
}

/**
 * A symbol for the behaviors of a component instance.
 */
const BEHAVIORS_SYMBOL: unique symbol = Symbol();

/**
 * The behaviors of a component instance.
 */
interface BehaviorsState {
    /**
     * The behaviors bound to the component, in order of connection.
     */
    bindings?: Binding[];
    /**
     * Whether the component is connected and rendered, so its behaviors can be connected.
     */
    ready: boolean;
    /**
     * Whether the component has rendered since the last evaluation of the conditions.
     */
    rendered?: boolean;
}

/**
 * Get (or create) the behaviors of a component instance.
 * @param element The component instance.
 * @returns The state of the behaviors.
 */
const ensureState = (element: ComponentInstance): BehaviorsState => {
    const target = element as ComponentInstance & { [BEHAVIORS_SYMBOL]?: BehaviorsState };
    const state = target[BEHAVIORS_SYMBOL] ?? { ready: false };
    target[BEHAVIORS_SYMBOL] = state;
    return state;
};

/**
 * Run a method for every binding, also if one of them throws.
 * @param bindings The list of bindings.
 * @param callback The method to run.
 * @throws The first error, after all the bindings have been handled.
 */
const forEachBinding = (bindings: Binding[], callback: (binding: Binding) => void): void => {
    const errors: unknown[] = [];
    for (const binding of bindings) {
        try {
            callback(binding);
        } catch (error) {
            errors.push(error);
        }
    }
    if (errors.length) {
        throw errors[0];
    }
};

/**
 * Connect or disconnect a behavior, if it is not already.
 * @param binding The binding of the behavior.
 * @param active True to connect the behavior.
 */
const toggle = (binding: Binding, active: boolean): void => {
    if (binding.active === active) {
        return;
    }
    // before the call: a behavior can change the state of the component, which evaluates the conditions again
    binding.active = active;
    if (active) {
        binding.behavior.connect();
    } else {
        binding.behavior.disconnect();
    }
};

/**
 * Mark a component as rendered: its connected behaviors are updated with the next evaluation of the conditions.
 * @param element The component instance.
 */
export const markRendered = (element: ComponentInstance): void => {
    ensureState(element).rendered = true;
};

/**
 * Connect and disconnect the behaviors of a connected component according to their conditions.
 * After a render, the ones that were already connected are updated.
 * @param element The component instance.
 */
export const updateBehaviors = (element: ComponentInstance): void => {
    const state = (element as ComponentInstance & { [BEHAVIORS_SYMBOL]?: BehaviorsState })[BEHAVIORS_SYMBOL];
    if (!state) {
        return;
    }
    const { bindings, rendered } = state;
    state.rendered = false;
    if (!state.ready || !bindings) {
        return;
    }
    forEachBinding([...bindings], (binding) => {
        // a previous behavior may have disconnected the component, or removed this one
        if (state.ready && bindings.includes(binding)) {
            const { when } = binding.options;
            const { active } = binding;
            toggle(binding, !when || !!when.call(element, element));
            if (rendered && active && binding.active) {
                binding.behavior.update?.();
            }
        }
    });
};

/**
 * Disconnect the eager behaviors of a connected component whose condition is no longer true.
 * @param element The component instance.
 */
export const releaseBehaviors = (element: ComponentInstance): void => {
    const state = (element as ComponentInstance & { [BEHAVIORS_SYMBOL]?: BehaviorsState })[BEHAVIORS_SYMBOL];
    const bindings = state?.bindings?.filter((binding) => binding.active && binding.options.eager);
    if (!state?.ready || !bindings?.length) {
        return;
    }
    forEachBinding(bindings, (binding) => {
        const { when } = binding.options;
        // a previous behavior may have disconnected this one, with the component or alone
        if (binding.active && when && !when.call(element, element)) {
            toggle(binding, false);
        }
    });
};

/**
 * Connect the behaviors of a component, in order.
 * @param element The component instance.
 */
export const connectBehaviors = (element: ComponentInstance): void => {
    ensureState(element).ready = true;
    updateBehaviors(element);
};

/**
 * Disconnect the behaviors of a component, in reverse order.
 * @param element The component instance.
 */
export const disconnectBehaviors = (element: ComponentInstance): void => {
    const state = ensureState(element);
    state.ready = false;
    if (state.bindings) {
        forEachBinding([...state.bindings].reverse(), (binding) => toggle(binding, false));
    }
};

/**
 * Bind a behavior to a component.
 * @param element The component instance.
 * @param behavior The behavior to bind.
 * @param options The binding options.
 * @throws If the behavior does not have the `connect` and `disconnect` methods.
 */
export const bindBehavior = (element: ComponentInstance, behavior: Behavior, options: BehaviorOptions): void => {
    if (typeof behavior?.connect !== 'function' || typeof behavior.disconnect !== 'function') {
        throw new TypeError('A behavior must have the `connect` and `disconnect` methods');
    }
    const state = ensureState(element);
    state.bindings ??= [];
    const { bindings } = state;
    if (bindings.some((binding) => binding.behavior === behavior)) {
        throw new Error('The behavior has already been added to the component');
    }
    bindings.push({ behavior, options, active: false });
};

/**
 * Disconnect a behavior and unbind it from a component.
 * @param element The component instance.
 * @param behavior The behavior to unbind.
 */
export const unbindBehavior = (element: ComponentInstance, behavior: Behavior): void => {
    const bindings = ensureState(element).bindings ?? [];
    const index = bindings.findIndex((binding) => binding.behavior === behavior);
    if (index !== -1) {
        const [binding] = bindings.splice(index, 1);
        toggle(binding, false);
    }
};

/**
 * Register the decorated behaviors of a class of the prototype chain of a component.
 * It must be invoked from the derived class to the base one.
 * @param prototype The component prototype.
 * @param ctr The class of the chain.
 */
export const defineBehaviors = <T extends ComponentInstance, C extends ComponentConstructor<T>>(
    prototype: T,
    ctr: C
): void => {
    const metadata = getMetadata(ctr)?.behaviors;
    if (!metadata) {
        return;
    }
    // the behaviors of the base class come first, with the options of the derived class if it declares them again
    const definition = getDefinition(prototype);
    definition.behaviors = new Map([...metadata, ...(definition.behaviors ?? [])]);
};

/**
 * Add behavior metadata to a context.
 * @param key The decorator symbol context.
 * @param propertyKey The name of the field.
 * @param options The binding options.
 */
const addBehaviorMetadata = (key: object, propertyKey: PropertyKey, options: BehaviorOptions) => {
    const metadata = ensureMetadata(key);
    metadata.behaviors ??= new Map();
    metadata.behaviors.set(propertyKey, options);
};

/**
 * A decorator for the fields that contain a behavior.
 * The behavior is connected and disconnected with the component.
 * @param options The binding options.
 * @returns The decorator initializer.
 */
// biome-ignore lint/suspicious/noExplicitAny: In order to support both TS and Babel decorators, we need to allow any type here.
export function behavior<T extends ComponentInstance = any>(options: BehaviorOptions<T> = {}): any {
    return <E extends ComponentInstance, P extends keyof E>(targetOrClassElement: E, propertyKey?: P) => {
        if (typeof propertyKey === 'object') {
            const context = propertyKey as ClassFieldDecoratorContext;
            if (
                (context.kind !== 'field' && (context.kind as string) !== 'accessor') ||
                context.static ||
                context.private
            ) {
                throw new TypeError('The @behavior decorator can be used only on class fields that are not private');
            }
            addBehaviorMetadata(context.metadata, context.name, options);
            return;
        }

        if (propertyKey !== undefined) {
            addBehaviorMetadata(targetOrClassElement, propertyKey, options);
            return;
        }

        const classElement = targetOrClassElement as unknown as ClassElement<E, E[P]>;
        if (classElement.kind !== 'field' || classElement.placement !== 'own') {
            throw new TypeError('The @behavior decorator can be used only on class fields that are not private');
        }

        return {
            ...classElement,
            finisher(ctr: Constructor<E>) {
                addBehaviorMetadata(ctr.prototype, classElement.key, options);
            },
        };
    };
}
