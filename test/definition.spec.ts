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

        expect(Object.keys(DNA.getDefinition(DerivedElement.prototype).properties ?? {})).toEqual(['second', 'first']);
        expect(Object.keys(DNA.getDefinition(BaseElement.prototype).properties ?? {})).toEqual(['first']);
        expect(Object.keys(DNA.getDefinition(DerivedElement.prototype).observers ?? {})).toEqual(['second', 'first']);
        expect(Object.keys(DNA.getDefinition(BaseElement.prototype).observers ?? {})).toEqual(['first']);
        expect(DNA.getDefinition(DerivedElement.prototype).listeners?.map(([event]) => event)).toEqual([
            'focus',
            'click',
        ]);
        expect(DNA.getDefinition(BaseElement.prototype).listeners?.map(([event]) => event)).toEqual(['click']);
    });

    it('should not share the definition of a defined base component', () => {
        const BaseElement = DNA.define('test-definition-3', class extends DNA.Component {});
        const DerivedElement = DNA.define('test-definition-4', class extends BaseElement {});
        DNA.getDefinition(BaseElement.prototype).listeners = [['click', null, vi.fn()]];
        DNA.defineProperty(BaseElement.prototype, 'title', {});

        expect(DNA.getDefinition(DerivedElement.prototype)).toEqual({});
        expect(DNA.getDefinition(new BaseElement())).toBe(DNA.getDefinition(BaseElement.prototype));
    });

    it('should use what is added to an empty definition', () => {
        const TestElement = DNA.define('test-definition-9', class extends DNA.Component {});
        expect(TestElement.observedAttributes).toEqual(['id']);
        expect(DNA.getProperty(new TestElement(), 'title')).toBeUndefined();
        expect(DNA.getDefinition(TestElement.prototype)).toEqual({});

        const listener = vi.fn();
        DNA.getDefinition(TestElement.prototype).listeners = [['click', null, listener]];
        const element = new TestElement();
        element.click();
        expect(listener).toHaveBeenCalledOnce();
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
        expect(Object.keys(DNA.getDefinition(DerivedElement.prototype).properties ?? {})).toEqual(['second', 'first']);
        expect(Object.keys(DNA.getDefinition(BaseElement.prototype).properties ?? {})).toEqual(['first']);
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

    it('should return the collections of the definition with the deprecated getters', () => {
        const TestElement = DNA.define('test-definition-10', class extends DNA.Component {});
        const definition = DNA.getDefinition(TestElement.prototype);
        const listener = vi.fn();
        DNA.getListeners(TestElement.prototype).push(['click', null, listener]);
        expect(DNA.getListeners(TestElement.prototype)).toBe(definition.listeners);
        expect(DNA.getProperties(TestElement.prototype)).toBe(definition.properties);
        expect(DNA.getObservers(TestElement.prototype)).toBe(definition.observers);
        new TestElement().click();
        expect(listener).toHaveBeenCalledOnce();
    });

    it('should not find the members of `Object.prototype` among the properties', () => {
        const TestElement = DNA.define('test-definition-11', class extends DNA.Component {});
        DNA.defineProperty(TestElement.prototype, 'title', {});
        const element = new TestElement();
        expect(DNA.getProperty(element, 'constructor' as 'title')).toBeUndefined();
        expect(() => element.observe('toString' as 'title', vi.fn())).toThrow('Missing property toString');
    });

    it('should inherit the definition of the new prototype when the own one is deleted', () => {
        const OldElement = DNA.define('test-definition-12', class extends DNA.Component {});
        const NewElement = DNA.define('test-definition-13', class extends DNA.Component {});
        const symbol = Object.getOwnPropertySymbols(OldElement.prototype).find(
            (key) => Reflect.get(OldElement.prototype, key) === DNA.getDefinition(OldElement.prototype)
        ) as symbol;
        expect(Reflect.deleteProperty(OldElement.prototype, symbol)).toBe(true);
        Object.setPrototypeOf(OldElement.prototype, NewElement.prototype);
        expect(DNA.getDefinition(OldElement.prototype)).toBe(DNA.getDefinition(NewElement.prototype));
    });

    it('should throw if the component has not been finalized', () => {
        class TestElement extends DNA.Component {}
        expect(() => DNA.getDefinition(TestElement.prototype)).toThrow('has not been finalized');
        expect(() => DNA.getProperties(TestElement.prototype)).toThrow('has not been finalized');
        expect(() => DNA.getObservers(TestElement.prototype)).toThrow('has not been finalized');
        expect(() => DNA.getListeners(TestElement.prototype)).toThrow('has not been finalized');
    });
});
