import * as utils from '@chialab/dna/utils';
import { describe, expect, expectTypeOf, it } from 'vitest';

const { isElement, isHTMLElement, isText } = utils;

describe('utils', () => {
    const div = document.createElement('div');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const text = document.createTextNode('text');
    const others = [
        document.createComment('comment'),
        document.createDocumentFragment(),
        document,
        window,
        null,
        undefined,
        'div',
        {},
    ];

    it('should export only the helpers', () => {
        expect(Object.keys(utils).sort()).toEqual(['isElement', 'isHTMLElement', 'isText']);
    });

    it('should find the elements', () => {
        expect([div, svg, text, ...others].filter(isElement)).toEqual([div, svg]);
    });

    it('should find the HTML elements', () => {
        expect([div, svg, text, ...others].filter(isHTMLElement)).toEqual([div]);
        expect(isHTMLElement(document.createElement('test-utils-unknown'))).toBe(true);
    });

    it('should find the HTML elements of another document', () => {
        const iframe = document.createElement('iframe');
        document.body.appendChild(iframe);
        const element = iframe.contentDocument?.createElement('div');
        expect(element instanceof HTMLElement).toBe(false);
        expect(isHTMLElement(element)).toBe(true);
        iframe.remove();
    });

    it('should find the texts', () => {
        expect([div, svg, text, ...others].filter(isText)).toEqual([text]);
    });

    it('should narrow the type of a list of nodes', () => {
        const nodes: Node[] = [div, text];
        expectTypeOf(nodes.filter(isElement)).toEqualTypeOf<Element[]>();
        expectTypeOf(nodes.filter(isHTMLElement)).toEqualTypeOf<HTMLElement[]>();
        expectTypeOf(nodes.filter(isText)).toEqualTypeOf<Text[]>();
    });
});
