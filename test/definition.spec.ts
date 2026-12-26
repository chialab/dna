import * as DNA from '@chialab/dna';
import { describe, expect, it, vi } from 'vitest';

describe('Definition', () => {
    it('should keep the decorators of a derived class out of the base one', () => {
        class Base extends DNA.Component {
            @DNA.property({ type: String })
            first?: string;

            @DNA.listen('click')
            @DNA.observe('first')
            onBase() {
                //
            }
        }

        class Derived extends Base {
            @DNA.property({ type: String })
            second?: string;

            @DNA.listen('focus')
            @DNA.observe('second')
            onDerived() {
                //
            }
        }

        // the derived class is defined first, when the base one has already been decorated
        const DerivedElement = DNA.define('test-definition-1', Derived);
        const BaseElement = DNA.define('test-definition-2', Base);

        expect(Object.keys(DNA.getProperties(DerivedElement.prototype))).toEqual(['second', 'first']);
        expect(Object.keys(DNA.getProperties(BaseElement.prototype))).toEqual(['first']);
        expect(Object.keys(DNA.getObservers(DerivedElement.prototype))).toEqual(['second', 'first']);
        expect(Object.keys(DNA.getObservers(BaseElement.prototype))).toEqual(['first']);
        expect(DNA.getListeners(DerivedElement.prototype).map(([event]) => event)).toEqual(['focus', 'click']);
        expect(DNA.getListeners(BaseElement.prototype).map(([event]) => event)).toEqual(['click']);
    });

    it('should not share the definition of a defined base component', () => {
        const BaseElement = DNA.define('test-definition-3', class extends DNA.Component {});
        const DerivedElement = DNA.define('test-definition-4', class extends BaseElement {});
        DNA.getListeners(BaseElement.prototype).push(['click', null, vi.fn()]);
        DNA.defineProperty(BaseElement.prototype, 'title', {});

        expect(DNA.getListeners(DerivedElement.prototype)).toEqual([]);
        expect(DNA.getProperties(DerivedElement.prototype)).toEqual({});
        expect(DNA.getListeners(new BaseElement())).toBe(DNA.getListeners(BaseElement.prototype));
    });

    it('should use what is added to an empty definition', () => {
        const TestElement = DNA.define('test-definition-9', class extends DNA.Component {});
        expect(TestElement.observedAttributes).toEqual([]);
        expect(DNA.getProperty(new TestElement(), 'title')).toBeUndefined();

        const listener = vi.fn();
        DNA.getListeners(TestElement.prototype).push(['click', null, listener]);
        const element = new TestElement();
        element.click();
        expect(listener).toHaveBeenCalledOnce();
        expect(DNA.getListeners(TestElement.prototype)).toHaveLength(1);
    });

    it('should read only the metadata of the class with standard decorators', () => {
        const baseMetadata: DecoratorMetadataObject = {};
        const metadata: DecoratorMetadataObject = Object.create(baseMetadata);
        class Base extends DNA.Component {
            static [Symbol.metadata]: DecoratorMetadataObject = baseMetadata;
        }
        class Derived extends Base {
            static [Symbol.metadata] = metadata;
        }
        DNA.property()(undefined as never, { kind: 'field', name: 'first', metadata: baseMetadata } as never);
        DNA.property()(undefined as never, { kind: 'field', name: 'second', metadata } as never);

        const DerivedElement = DNA.define('test-definition-5', Derived);
        const BaseElement = DNA.define('test-definition-6', Base);
        expect(Object.keys(DNA.getProperties(DerivedElement.prototype))).toEqual(['second', 'first']);
        expect(Object.keys(DNA.getProperties(BaseElement.prototype))).toEqual(['first']);
    });

    it('should support classes without metadata', () => {
        class TestElement extends DNA.Component {
            static [Symbol.metadata] = null;
        }
        expect(() => DNA.define('test-definition-7', TestElement)).not.toThrow();
    });

    it('should keep the observers of each instance', () => {
        const TestElement = DNA.define(
            'test-definition-8',
            class extends DNA.Component {
                static get properties() {
                    return { value: { type: Number } };
                }

                declare value: number;
            }
        );
        const first = new TestElement();
        const second = new TestElement();
        const observer = vi.fn();
        first.observe('value', observer);
        second.value = 1;
        expect(observer).not.toHaveBeenCalled();
        first.value = 2;
        expect(observer).toHaveBeenCalledOnce();
    });

    it('should throw if the component has not been finalized', () => {
        class TestElement extends DNA.Component {}
        expect(() => DNA.getProperties(TestElement.prototype)).toThrow('has not been finalized');
        expect(() => DNA.getObservers(TestElement.prototype)).toThrow('has not been finalized');
        expect(() => DNA.getListeners(TestElement.prototype)).toThrow('has not been finalized');
    });
});
