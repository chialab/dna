import * as DNA from '@chialab/dna';
import { isElement, isHTMLElement, isText } from '@chialab/dna/utils';
import { describe, expect, it } from 'vitest';

describe(
    'Component',
    () => {
        it('should check the nodes without a DOM', () => {
            for (const check of [isElement, isHTMLElement, isText]) {
                expect(check(null)).toBe(false);
                expect(check({})).toBe(false);
            }
        });

        it('should define a component', () => {
            expect(() => {
                DNA.define(
                    'test-component-1-node',
                    class TestElement extends DNA.Component {
                        static globalStyles = ['test-component-1-node { color: red; }'];
                    }
                );
            }).not.toThrow();
        });

        it('should define a builtin component', () => {
            expect(() => {
                DNA.define('test-component-2-node', class TestElement extends DNA.Component {}, {
                    extends: 'article',
                });
            }).not.toThrow();
        });

        it('should throw on construct', () => {
            expect(() => {
                const TestElement = DNA.define('test-component-3-node', class TestElement extends DNA.Component {});

                expect(new TestElement()).toBeDefined();
            }).toThrow();
        });
    },
    10 * 1000
);
