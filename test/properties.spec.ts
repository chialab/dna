import _decorate from '@babel/runtime/helpers/decorate';
import * as DNA from '@chialab/dna';
import { __decorate } from 'tslib';
import { describe, expect, it, vi } from 'vitest';

describe(
    'property',
    () => {
        describe('@property', () => {
            it('should define a property', () => {
                @DNA.customElement('test-properties-1')
                class MyElement extends DNA.Component {
                    @DNA.property()
                    testProp?: number;
                }

                expect(new MyElement()).toHaveProperty('testProp', undefined);
            });

            it('should update component on a property change', () => {
                @DNA.customElement('test-properties-2')
                class MyElement extends DNA.Component {
                    @DNA.property()
                    testProp = 42;

                    render() {
                        return this.testProp;
                    }
                }

                const element = new MyElement();
                document.body.appendChild(element);
                expect(element).toHaveProperty('textContent', '42');
                element.testProp = 84;
                expect(element).toHaveProperty('textContent', '84');
                document.body.removeChild(element);
            });

            it('should not update component on a property change if not requested', () => {
                @DNA.customElement('test-properties-3')
                class MyElement extends DNA.Component {
                    @DNA.property({ update: false })
                    testProp = 42;

                    render() {
                        return this.testProp;
                    }
                }

                const element = new MyElement();
                document.body.appendChild(element);
                expect(element).toHaveProperty('textContent', '42');
                element.testProp = 84;
                expect(element).toHaveProperty('textContent', '42');
                document.body.removeChild(element);
            });

            it('should define a property with a defaultValue', () => {
                @DNA.customElement('test-properties-4')
                class MyElement extends DNA.Component {
                    @DNA.property()
                    testProp = 42;
                }

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
            });

            it('should define a property with single type checker', () => {
                @DNA.customElement('test-properties-5')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        type: String,
                    })
                    testProp?: string;
                }

                const element = new MyElement();
                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    element.testProp = 42;
                }).toThrow(TypeError);
            });

            it('should define a property with multiple type checkers', () => {
                @DNA.customElement('test-properties-6')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        type: [String, Boolean],
                    })
                    testProp?: string | boolean;
                }

                const element = new MyElement();
                element.testProp = 'string';
                expect(element).toHaveProperty('testProp', 'string');

                element.testProp = true;
                expect(element).toHaveProperty('testProp', true);

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    element.testProp = 42;
                }).toThrow(TypeError);
            });

            it('should define a property with custom validation', () => {
                @DNA.customElement('test-properties-7')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        type: [String, Boolean],
                        validate(value) {
                            if (typeof value === 'string') {
                                return value !== 'invalid';
                            }

                            return true;
                        },
                    })
                    testProp?: string | boolean;
                }

                const element = new MyElement();
                element.testProp = 'string';
                expect(element).toHaveProperty('testProp', 'string');

                element.testProp = true;
                expect(element).toHaveProperty('testProp', true);

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    element.testProp = 42;
                }).toThrow(TypeError);
                expect(() => {
                    element.testProp = 'invalid';
                }).toThrow(TypeError);
            });

            it('should define a property with custom getter', () => {
                @DNA.customElement('test-properties-8')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        getter(value) {
                            return (value as number) * 2;
                        },
                    })
                    testProp = 42;
                }

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 84);

                element.testProp = 2;
                expect(element).toHaveProperty('testProp', 4);
            });

            it('should define a property with custom setter', () => {
                @DNA.customElement('test-properties-9')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        attribute: false,
                        setter(value) {
                            return value / 2;
                        },
                    })
                    testProp = 42;
                }

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);

                element.testProp = 2;
                expect(element).toHaveProperty('testProp', 1);
            });

            it('should reflect and observe the value the setter returned', () => {
                const observer = vi.fn();

                @DNA.customElement('test-properties-9b')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        attribute: 'test-prop',
                        observe: observer,
                        setter(value) {
                            return (value as number) / 2;
                        },
                    })
                    testProp = 42;
                }

                const element = new MyElement();
                element.testProp = 4;

                // what the setter returned, not what was assigned
                expect(element.testProp).toBe(2);
                expect(element.getAttribute('test-prop')).toBe('2');
                expect(observer).toHaveBeenLastCalledWith(42, 2, 'testProp');
            });

            it('should keep the initial value of native class fields', () => {
                // what compilers emit for native fields: the value is defined, not assigned
                const defineField = (element: object, name: string, value: unknown) =>
                    Object.defineProperty(element, name, {
                        value,
                        configurable: true,
                        enumerable: true,
                        writable: true,
                    });

                class Base extends DNA.Component {
                    declare value: number;
                    declare empty?: number;
                    declare withDefault: number;

                    constructor() {
                        super();
                        defineField(this, 'value', 1);
                        defineField(this, 'empty', undefined);
                        defineField(this, 'withDefault', 1);
                    }
                }
                DNA.property({ type: Number })(Base.prototype, 'value');
                DNA.property({ type: Number })(Base.prototype, 'empty');
                DNA.property({ type: Number, defaultValue: 5 })(Base.prototype, 'withDefault');
                const BaseElement = DNA.define('test-property-native-field-1', Base);

                class Derived extends BaseElement {
                    constructor() {
                        super();
                        defineField(this, 'value', 3);
                    }
                }
                const DerivedElement = DNA.define('test-property-native-field-2', Derived);

                const element = new BaseElement();
                expect(element.value).toBe(1);
                expect(element.empty).toBeUndefined();
                expect(element.withDefault).toBe(1);
                expect(new DerivedElement().value).toBe(3);

                const observer = vi.fn();
                element.observe('value', observer);
                element.value = 2;
                expect(observer).toHaveBeenCalledExactlyOnceWith(1, 2, 'value');
            });

            it('should use the value of the field over the default one', () => {
                class Base extends DNA.Component {
                    @DNA.property({ type: Number, defaultValue: 5 })
                    assigned = 1;

                    @DNA.property({ type: Number, defaultValue: 5 })
                    falsy: number | null = 0;

                    @DNA.property({ type: Number, defaultValue: 5 })
                    inherited?: number;
                }
                const BaseElement = DNA.define('test-property-default-1', Base);
                const DerivedElement = DNA.define(
                    'test-property-default-2',
                    class extends BaseElement {
                        inherited = 3;
                    }
                );

                const element = new BaseElement();
                expect(element.assigned).toBe(1);
                expect(element.falsy).toBe(0);
                expect(element.inherited).toBe(5);
                expect(new DerivedElement().inherited).toBe(3);
            });

            it('should notify the values set before the upgrade over native class fields', () => {
                const element = document.createElement('test-property-native-field-3') as HTMLElement & {
                    value: number;
                };
                element.value = 1;
                document.body.append(element);

                const observer = vi.fn();
                class TestElement extends DNA.Component {
                    constructor() {
                        super();
                        Object.defineProperty(this, 'value', { value: 1, configurable: true, writable: true });
                    }
                }
                DNA.property({ type: Number, observe: observer })(TestElement.prototype, 'value');
                DNA.define('test-property-native-field-3', TestElement);

                expect(element.value).toBe(1);
                expect(observer).toHaveBeenCalledExactlyOnceWith(undefined, 1, 'value');
                element.remove();
            });

            it('should define a property with decorated accessor', () => {
                @DNA.customElement('test-properties-10')
                class MyElement extends DNA.Component {
                    @DNA.property()
                    get testProp(): number {
                        return this.getInnerPropertyValue('testProp') * 2;
                    }
                    set testProp(value) {
                        this.setInnerPropertyValue('testProp', value);
                    }

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.testProp = 42;
                    }
                }

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 84);

                element.testProp = 2;
                expect(element).toHaveProperty('testProp', 4);
            });

            it('should define a property with a decorated `accessor` field', () => {
                const define = (name: string, declaration: DNA.PropertyDeclaration, initial?: number) => {
                    // what compilers emit for `@property(declaration) accessor value = initial`
                    class Base extends DNA.Component {
                        #value = initial;
                        get value() {
                            return this.#value;
                        }
                        set value(value) {
                            this.#value = value;
                        }

                        inConstructor = this.value;
                    }
                    const metadata: DecoratorMetadataObject = {};
                    Object.defineProperty(Base, Symbol.metadata, { value: metadata });
                    DNA.property(declaration)(Object.getOwnPropertyDescriptor(Base.prototype, 'value'), {
                        kind: 'accessor',
                        name: 'value',
                        metadata,
                    });
                    return [DNA.define(`${name}-base`, class extends Base {}), DNA.define(name, Base)];
                };

                const elements = define('test-property-accessor-1', { type: Number, event: true }, 1);
                for (const TestElement of elements) {
                    const element = new TestElement();
                    expect(element.inConstructor).toBe(1);
                    expect(element.value).toBe(1);

                    const observer = vi.fn();
                    const listener = vi.fn();
                    const render = vi.spyOn(element, 'render');
                    element.observe('value', observer);
                    element.addEventListener('valuechange', listener);
                    document.body.append(element);
                    render.mockClear();

                    element.value = 2;
                    expect(element.value).toBe(2);
                    expect(observer).toHaveBeenCalledExactlyOnceWith(1, 2, 'value');
                    expect(listener).toHaveBeenCalledOnce();
                    expect(render).toHaveBeenCalledOnce();
                    expect(element.getAttribute('value')).toBe('2');
                    expect(() => {
                        element.value = 'test' as unknown as number;
                    }).toThrow(TypeError);
                    expect(element.value).toBe(2);
                    element.remove();
                }

                const [WithDefault] = define('test-property-accessor-2', { defaultValue: 5 });
                expect(new WithDefault().value).toBe(5);
            });

            it('should define a property with decorated accessor in a subclass', () => {
                @DNA.customElement('test-properties-37')
                class MyElement extends DNA.Component {
                    @DNA.property()
                    get testProp(): number {
                        return this.getInnerPropertyValue('testProp') * 2;
                    }
                    set testProp(value) {
                        this.setInnerPropertyValue('testProp', value);
                    }

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.testProp = 42;
                    }
                }

                @DNA.customElement('test-properties-38')
                class MyElement2 extends MyElement {}

                const element = new MyElement2();
                expect(element).toHaveProperty('testProp', 84);

                element.testProp = 2;
                expect(element).toHaveProperty('testProp', 4);
            });

            it('should inherit a property with a single observer', () => {
                const listener = vi.fn();

                @DNA.customElement('test-properties-11')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        observe: listener,
                    })
                    testProp = 42;
                }

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                expect(listener).not.toHaveBeenCalled();

                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(42, 84, 'testProp');
            });

            it('should define a property with observe decorator', () => {
                const listener = vi.fn();

                @DNA.customElement('test-properties-12')
                class MyElement extends DNA.Component {
                    @DNA.property()
                    testProp = 42;

                    @DNA.observe('testProp')
                    listener(oldValue?: number, newValue?: number, propName?: string) {
                        listener(oldValue, newValue, propName);
                    }
                }

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                expect(listener).not.toHaveBeenCalled();
                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(42, 84, 'testProp');
            });

            it('should not merge observe decorators', () => {
                const listener = vi.fn();
                const listener2 = vi.fn();

                @DNA.customElement('test-properties-13')
                class MyParent extends DNA.Component {
                    @DNA.property()
                    testProp = 42;

                    @DNA.observe('testProp')
                    listener(oldValue?: number, newValue?: number) {
                        listener(oldValue, newValue);
                    }
                }

                @DNA.customElement('test-properties-14')
                class MyElement extends MyParent {
                    @DNA.observe('testProp')
                    listener2(oldValue?: number, newValue?: number) {
                        listener2(oldValue, newValue);
                    }
                }

                const parent = new MyParent();
                parent.testProp = 84;
                expect(parent).toHaveProperty('testProp', 84);
                expect(listener).toHaveBeenCalled();
                expect(listener2).not.toHaveBeenCalled();

                const element = new MyElement();
                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener2).toHaveBeenCalled();
            });

            it('should define a property with observe decorator (typescript)', () => {
                const listener = vi.fn();

                let MyElement = class MyElement extends DNA.Component {
                    declare testProp?: number;

                    constructor() {
                        super();
                        this.testProp = 42;
                    }

                    listener(oldValue?: number, newValue?: number, propName?: string) {
                        listener(oldValue, newValue, propName);
                    }
                };

                __decorate([DNA.property()], MyElement.prototype, 'testProp', undefined);
                __decorate([DNA.observe('testProp')], MyElement.prototype, 'listener', undefined);
                MyElement = __decorate([DNA.customElement('test-properties-36')], MyElement);

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                expect(listener).not.toHaveBeenCalled();
                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(42, 84, 'testProp');
            });

            it('should define a property with observe decorator (babel)', () => {
                const listener = vi.fn();

                const MyElement = _decorate(
                    [DNA.customElement('test-properties-15')],
                    (_initialize, _DNA$Component) => {
                        class MyElement extends _DNA$Component {
                            declare testProp?: number;

                            constructor(node?: HTMLElement) {
                                super(node);

                                _initialize(this);
                            }
                        }

                        return {
                            F: MyElement,
                            d: [
                                {
                                    kind: 'field',
                                    decorators: [DNA.property()],
                                    key: 'testProp',

                                    value() {
                                        return 42;
                                    },
                                },
                                {
                                    kind: 'method',
                                    decorators: [DNA.observe('testProp')],
                                    key: 'listener',
                                    value: listener,
                                },
                            ],
                        };
                    },
                    DNA.Component
                );

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                expect(listener).not.toHaveBeenCalled();
                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(42, 84, 'testProp');
            });

            it('should define a property with multiple observers', () => {
                const listener1 = vi.fn();
                const listener2 = vi.fn();
                @DNA.customElement('test-properties-16')
                class MyElement extends DNA.Component {
                    @DNA.property({
                        observers: [listener1, listener2],
                    })
                    testProp = 42;
                }

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                expect(listener1).not.toHaveBeenCalled();
                expect(listener2).not.toHaveBeenCalled();
                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener1).toHaveBeenCalled();
                expect(listener2).toHaveBeenCalled();
                expect(listener1).toHaveBeenCalledWith(42, 84, 'testProp');
                expect(listener2).toHaveBeenCalledWith(42, 84, 'testProp');
            });

            it('should restore a property after upgrade', () => {
                const tagName = 'test-properties-17';
                const element = document.createElement(tagName) as InstanceType<typeof MyElement>;

                expect(element).not.toHaveProperty('testProp');
                expect(element.getAttribute('test-prop')).toBeNull();
                element.testProp = 84;
                expect(element.getAttribute('test-prop')).toBeNull();

                class MyElement extends DNA.Component {
                    @DNA.property({
                        attribute: 'test-prop',
                    })
                    testProp = 42;
                }
                expect(element).not.toBeInstanceOf(MyElement);
                DNA.define(tagName, MyElement);
                window.customElements.upgrade(element);

                expect(element).toBeInstanceOf(MyElement);
                expect(element).toHaveProperty('testProp', 84);
                expect(element.getAttribute('test-prop')).toBe('84');
            });

            it('should discard a getter property after upgrade', () => {
                const element = document.createElement('test-properties-18') as InstanceType<typeof MyElement>;

                expect(element).not.toHaveProperty('testProp');
                // @ts-expect-error testProp is not defined yet
                element.testProp = 84;

                class MyElement extends DNA.Component {
                    @DNA.property()
                    get testProp() {
                        return 42;
                    }
                }

                expect(element).not.toBeInstanceOf(MyElement);
                DNA.define('test-properties-18', MyElement);
                window.customElements.upgrade(element);

                expect(element).toBeInstanceOf(MyElement);
                expect(element).toHaveProperty('testProp', 42);
            });
        });

        describe('properties getter', () => {
            it('should define a property', () => {
                const MyElement = DNA.define(
                    'test-properties-19',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: String,
                            };
                        }
                    }
                );

                expect(new MyElement()).toHaveProperty('testProp', undefined);
            });

            it('should define a property with a defaultValue', () => {
                const MyElement = DNA.define(
                    'test-properties-20',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    defaultValue: 42,
                                },
                            };
                        }
                    }
                );

                expect(new MyElement()).toHaveProperty('testProp', 42);
            });

            it('should define a property with single type checker', () => {
                const MyElement = DNA.define(
                    'test-properties-21',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    type: String,
                                },
                            };
                        }

                        declare testProp?: number;
                    }
                );

                expect(() => {
                    new MyElement().testProp = 42;
                }).toThrow(TypeError);
            });

            it('should define a property with multiple type checkers', () => {
                const MyElement = DNA.define(
                    'test-properties-22',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    type: [String, Boolean],
                                },
                            };
                        }

                        declare testProp?: string | boolean;
                    }
                );

                const element = new MyElement();
                element.testProp = 'string';
                expect(element).toHaveProperty('testProp', 'string');

                element.testProp = true;
                expect(element).toHaveProperty('testProp', true);
                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    element.testProp = 42;
                }).toThrow(TypeError);
            });

            it('should define a property with custom validation', () => {
                const MyElement = DNA.define(
                    'test-properties-23',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    type: [String, Boolean],
                                    validate(value: unknown) {
                                        if (typeof value === 'string') {
                                            return value !== 'invalid';
                                        }

                                        return true;
                                    },
                                },
                            };
                        }

                        declare testProp?: string | boolean;
                    }
                );

                const element = new MyElement();
                element.testProp = 'string';
                expect(element).toHaveProperty('testProp', 'string');
                element.testProp = true;
                expect(element).toHaveProperty('testProp', true);
                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    element.testProp = 42;
                }).toThrow(TypeError);
                expect(() => {
                    element.testProp = 'invalid';
                }).toThrow(TypeError);
            });

            it('should define a property with custom getter', () => {
                const MyElement = DNA.define(
                    'test-properties-24',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    defaultValue: 42,
                                    getter(value: unknown) {
                                        return (value as number) * 2;
                                    },
                                },
                            };
                        }

                        declare testProp?: number;
                    }
                );

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 84);
                element.testProp = 2;
                expect(element).toHaveProperty('testProp', 4);
            });

            it('should define a property with custom setter', () => {
                const MyElement = DNA.define(
                    'test-properties-25',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    attribute: false,
                                    defaultValue: 42,
                                    setter(value: unknown) {
                                        return (value as number) / 2;
                                    },
                                },
                            };
                        }

                        declare testProp?: number;
                    }
                );

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                element.testProp = 2;
                expect(element).toHaveProperty('testProp', 1);
            });

            it('should define a property with a single observer', () => {
                const listener = vi.fn();
                const MyElement = DNA.define(
                    'test-properties-26',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    defaultValue: 42,
                                    observe: listener,
                                },
                            };
                        }

                        declare testProp?: number;
                    }
                );

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                expect(listener).not.toHaveBeenCalled();
                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(42, 84, 'testProp');
            });

            it('should define a property with multiple observers', () => {
                const listener1 = vi.fn();
                const listener2 = vi.fn();
                const MyElement = DNA.define(
                    'test-properties-27',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    defaultValue: 42,
                                    observers: [listener1, listener2],
                                },
                            };
                        }

                        declare testProp?: number;
                    }
                );

                const element = new MyElement();
                expect(element).toHaveProperty('testProp', 42);
                expect(listener1).not.toHaveBeenCalled();
                expect(listener2).not.toHaveBeenCalled();
                element.testProp = 84;
                expect(element).toHaveProperty('testProp', 84);
                expect(listener1).toHaveBeenCalled();
                expect(listener2).toHaveBeenCalled();
                expect(listener1).toHaveBeenCalledWith(42, 84, 'testProp');
                expect(listener2).toHaveBeenCalledWith(42, 84, 'testProp');
            });

            it('should inherit and reduce the prototype chain', () => {
                class BaseElement extends DNA.Component {
                    static get properties(): Record<string, DNA.PropertyConfig> {
                        return {
                            inherit: String,
                            override: {
                                defaultValue: 42,
                            },
                        };
                    }

                    declare inherit?: string;
                    declare override?: number;
                }

                const MyElement = DNA.define(
                    'test-properties-28',
                    class extends BaseElement {
                        static get properties() {
                            return {
                                override: {
                                    defaultValue: 84,
                                },
                                newProp: {
                                    defaultValue: true,
                                },
                            };
                        }

                        declare newProp?: boolean;
                    }
                );
                const MyElement2 = DNA.define(
                    'test-properties-29',
                    class extends BaseElement {
                        static get properties() {
                            return {
                                newProp: {
                                    defaultValue: false,
                                },
                            };
                        }

                        declare newProp?: boolean;
                    }
                );

                const element = new MyElement();
                expect(element).toHaveProperty('inherit');
                expect(element).toHaveProperty('override', 84);
                expect(element).toHaveProperty('newProp', true);
                const element2 = new MyElement2();
                expect(element2).toHaveProperty('inherit');
                expect(element2).toHaveProperty('override', 42);
                expect(element2).toHaveProperty('newProp', false);
            });

            it('should inherit and reduce the prototype chain with decorator', () => {
                class BaseElement extends DNA.Component {
                    @DNA.property({
                        type: String,
                    })
                    inherit?: string;

                    @DNA.property()
                    override = 42;
                }

                @DNA.customElement('test-properties-30')
                class MyElement extends BaseElement {
                    @DNA.property()
                    override = 84;

                    @DNA.property()
                    newProp = true;
                }

                @DNA.customElement('test-properties-31')
                class MyElement2 extends BaseElement {
                    @DNA.property()
                    newProp = false;
                }

                const element = new MyElement();
                expect(element).toHaveProperty('inherit');
                expect(element).toHaveProperty('override', 84);
                expect(element).toHaveProperty('newProp', true);
                const element2 = new MyElement2();
                expect(element2).toHaveProperty('inherit');
                expect(element2).toHaveProperty('override', 42);
                expect(element2).toHaveProperty('newProp', false);
            });
        });

        describe('getObservers', () => {
            it('should return the observers of a component', () => {
                const observer = () => undefined;
                const TestElement = DNA.define(
                    'test-properties-get-observers-1',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                value: { type: Number, observe: observer },
                            };
                        }

                        declare value?: number;
                    }
                );

                expect(DNA.getObservers(TestElement.prototype)).toEqual({ value: [observer] });
            });

            it('should set up new instances with the returned observers', () => {
                const observer = vi.fn();
                const removed = vi.fn();
                const TestElement = DNA.define(
                    'test-properties-get-observers-2',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                value: { type: Number, observers: [observer, removed] },
                            };
                        }

                        declare value?: number;
                    }
                );

                DNA.getObservers(TestElement.prototype).value?.pop();
                const element = new TestElement();
                element.value = 1;

                expect(observer).toHaveBeenCalledOnce();
                expect(removed).not.toHaveBeenCalled();
            });
        });

        describe('#observe', () => {
            it('should observe property changes', () => {
                const listener = vi.fn();
                const MyElement = DNA.define(
                    'test-properties-32',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    defaultValue: 42,
                                },
                            };
                        }

                        declare testProp?: number;
                    }
                );
                const element = new MyElement();

                expect(listener).not.toHaveBeenCalled();
                element.testProp = 100;
                expect(listener).not.toHaveBeenCalled();
                element.observe('testProp', listener);
                element.testProp = 84;
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(100, 84, 'testProp');
            });

            it('should throw for undeclared properties', () => {
                const listener = vi.fn();
                const MyElement = DNA.define(
                    'test-properties-33',
                    class extends DNA.Component {
                        declare testProp?: number;
                    }
                );
                const element = new MyElement();

                expect(() => element.observe('testProp', listener)).toThrow(new Error('Missing property testProp'));
            });
        });

        describe('#unobserve', () => {
            it('should unobserve property changes', () => {
                const listener = vi.fn();
                const MyElement = DNA.define(
                    'test-properties-34',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                testProp: {
                                    defaultValue: 42,
                                },
                            };
                        }

                        declare testProp?: number;
                    }
                );

                const element = new MyElement();
                expect(listener).not.toHaveBeenCalled();
                element.observe('testProp', listener);
                element.testProp = 84;
                expect(listener).toHaveBeenCalled();
                element.unobserve('testProp', listener);
                element.testProp = 150;
                expect(listener).toHaveBeenCalledOnce();
            });

            it('should throw for undeclared properties', () => {
                const listener = vi.fn();
                const MyElement = DNA.define(
                    'test-properties-35',
                    class extends DNA.Component {
                        declare testProp?: number;
                    }
                );

                const element = new MyElement();
                expect(() => element.unobserve('testProp', listener)).toThrow(new Error('Missing property testProp'));
            });
        });
    },
    10 * 1000
);
