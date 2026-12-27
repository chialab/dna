/**
 * Utilities to work with the nodes, e.g. the ones slotted in a component.
 * This module does not import the runtime of the library, and can be loaded without a DOM.
 */

/**
 * Check if a value is an element, of any namespace.
 * @param node The value to check.
 * @returns True if the value is an element.
 */
export const isElement = (node: unknown): node is Element => (node as Node | null)?.nodeType === 1;

/**
 * Check if a value is an HTML element. The elements of other namespaces, such as `<svg>`, are not.
 * It also works with the elements of other documents, unlike `instanceof`.
 * @param node The value to check.
 * @returns True if the value is an HTML element.
 */
export const isHTMLElement = (node: unknown): node is HTMLElement =>
    isElement(node) && node.namespaceURI === 'http://www.w3.org/1999/xhtml';

/**
 * Check if a value is a text node.
 * @param node The value to check.
 * @returns True if the value is a text node.
 */
export const isText = (node: unknown): node is Text => (node as Node | null)?.nodeType === 3;
