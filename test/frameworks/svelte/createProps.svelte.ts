/**
 * Create the reactive properties of a component.
 * @param initialProps The initial properties.
 * @returns The reactive properties.
 */
export function createProps<T extends Record<string, unknown>>(initialProps: T): T {
    const props = $state(initialProps);

    return props;
}
