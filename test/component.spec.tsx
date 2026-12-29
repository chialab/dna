import _decorate from '@babel/runtime/helpers/decorate';
import * as DNA from '@chialab/dna';
import { afterEach, beforeEach, describe, expect, it, type Mock, onTestFinished, vi } from 'vitest';

describe(
    'Component',
    () => {
        let wrapper: HTMLElement;
        beforeEach(() => {
            wrapper = document.createElement('div');
            document.body.appendChild(wrapper);
        });

        afterEach(() => {
            if (wrapper.parentNode) {
                document.body.removeChild(wrapper);
            }
            if (document.adoptedStyleSheets) {
                document.adoptedStyleSheets = [];
            }
            document.head.querySelectorAll('style').forEach((style) => {
                style.remove();
            });
        });

        describe('#new', () => {
            it('should create a node', () => {
                const TestElement = DNA.define('test-component-1', class extends DNA.Component {});
                const element = new TestElement();

                expect(element).toBeInstanceOf(window.HTMLElement);
                expect(element).toHaveProperty('is', 'test-component-1');
                expect(element).toHaveProperty('tagName', 'TEST-COMPONENT-1');
            });

            it('should extend a native node', () => {
                const TestElement = DNA.define('test-component-2', class extends DNA.Component {}, {
                    extends: 'article',
                });
                const element = new TestElement();

                expect(element).toBeInstanceOf(window.HTMLElement);
                expect(element).toHaveProperty('is', 'test-component-2');
                expect(element).toHaveProperty('tagName', 'ARTICLE');
            });

            it('should create a base class starting from the anchor base class', () => {
                const TestElement = DNA.define('test-component-3', class extends DNA.HTML.Anchor {}, {
                    extends: 'a',
                });
                const element = new TestElement();
                element.href = 'https://www.webcomponents.org/introduction';

                expect(TestElement).not.toBe(HTMLAnchorElement);
                expect(element).toBeInstanceOf(HTMLAnchorElement);
                expect('href' in element).toBe(true);
            });

            it('should set up listeners and observers once with standard decorators', () => {
                const calls: string[] = [];
                const baseMetadata: DecoratorMetadataObject = {};
                const metadata: DecoratorMetadataObject = Object.create(baseMetadata);

                // what compilers emit for a class with standard decorators
                class Base extends DNA.Component {
                    onClick() {
                        calls.push('click');
                    }

                    onValue() {
                        calls.push('value');
                    }
                }
                Object.defineProperty(Base, Symbol.metadata, { value: baseMetadata });
                DNA.property()(undefined, { kind: 'field', name: 'value', metadata: baseMetadata });
                DNA.listen('click')(undefined, { kind: 'method', name: 'onClick', metadata: baseMetadata });
                DNA.observe('value')(undefined, { kind: 'method', name: 'onValue', metadata: baseMetadata });
                const BaseElement = DNA.define('test-component-standard-1', Base);

                class Derived extends BaseElement {
                    onDerivedClick() {
                        calls.push('derived click');
                    }
                }
                Object.defineProperty(Derived, Symbol.metadata, { value: metadata });
                DNA.listen('click')(undefined, { kind: 'method', name: 'onDerivedClick', metadata });
                const DerivedElement = DNA.define('test-component-standard-2', Derived);

                const base = new BaseElement() as Base & { value: number };
                base.value = 1;
                base.click();
                expect(calls).toEqual(['value', 'click']);

                calls.splice(0);
                const derived = new DerivedElement() as Derived & { value: number };
                derived.value = 1;
                derived.click();
                expect(calls).toEqual(['value', 'derived click', 'click']);
            });

            it('should throw if element is not defined', () => {
                class TestElement extends DNA.Component {}
                expect(() => new TestElement()).toThrow(TypeError);
            });

            it('should setup properties', () => {
                @DNA.customElement('test-component-4')
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            myCustomProp1: {
                                attribute: 'custom-prop',
                            },
                        };
                    }

                    declare myCustomProp1: string;

                    @DNA.property()
                    myCustomProp2 = '';

                    @DNA.property()
                    myCustomProp3 = '';
                }

                const element = new TestElement();
                expect(element).toHaveProperty('myCustomProp1');
                expect(element).toHaveProperty('myCustomProp2');
                expect(element).toHaveProperty('myCustomProp3');
                expect(element).not.toHaveProperty('myCustomProp4');
            });

            it('should setup properties with babel decorator', () => {
                const TestElement = _decorate(
                    [DNA.customElement('test-component-5')],
                    (_initialize, _DNA$Component) => {
                        class TestElement extends _DNA$Component {
                            constructor(node?: HTMLElement) {
                                super(node);
                                _initialize(this);
                            }
                        }

                        return {
                            F: TestElement,
                            d: [
                                {
                                    kind: 'get',
                                    static: true,
                                    key: 'properties',
                                    value() {
                                        return {
                                            myCustomProp1: {
                                                attribute: 'custom-prop',
                                            },
                                        };
                                    },
                                },
                                {
                                    kind: 'field',
                                    decorators: [DNA.property()],
                                    key: 'myCustomProp2',
                                    value() {
                                        return '';
                                    },
                                },
                                {
                                    kind: 'field',
                                    decorators: [DNA.property()],
                                    key: 'myCustomProp3',
                                    value() {
                                        return '';
                                    },
                                },
                            ],
                        };
                    },
                    DNA.Component
                );

                const element = new TestElement();
                expect(element).toHaveProperty('myCustomProp1');
                expect(element).toHaveProperty('myCustomProp2');
                expect(element).toHaveProperty('myCustomProp3');
                expect(element).not.toHaveProperty('myCustomProp4');
            });

            it('should setup properties for extended elements', () => {
                const _forceUpdate = vi.fn();

                @DNA.customElement('test-component-6', { extends: 'article' })
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            myCustomProp1: {
                                attribute: 'custom-prop',
                            },
                        };
                    }

                    declare myCustomProp1: string;

                    @DNA.property()
                    myCustomProp2 = '';

                    @DNA.property()
                    myCustomProp3 = '';

                    render() {
                        return this.myCustomProp1;
                    }

                    forceUpdate() {
                        _forceUpdate();
                        super.forceUpdate();
                    }
                }

                const element = new TestElement();
                expect(element).toHaveProperty('myCustomProp1');
                expect(element).toHaveProperty('myCustomProp2');
                expect(element).toHaveProperty('myCustomProp3');
                expect(element).not.toHaveProperty('myCustomProp4');
                expect(_forceUpdate).not.toHaveBeenCalled();

                element.myCustomProp1 = 'Hello';
                element.forceUpdate();
                expect(element).toHaveProperty('textContent', 'Hello');
            });

            it('should setup properties for extended components (ts over ts)', () => {
                @DNA.customElement('test-component-7')
                class BaseElement extends DNA.Component {
                    static get properties() {
                        return {
                            myCustomProp1: {
                                attribute: 'custom-prop',
                            },
                        };
                    }

                    declare myCustomProp1: string;

                    @DNA.property()
                    myCustomProp2 = '';

                    @DNA.property()
                    myCustomProp3 = '';

                    render() {
                        return this.myCustomProp1;
                    }
                }

                const _forceUpdate = vi.fn(() => undefined);

                @DNA.customElement('test-component-8')
                class TestElement extends BaseElement {
                    @DNA.property()
                    myCustomProp4 = '';

                    forceUpdate() {
                        _forceUpdate();
                        super.forceUpdate();
                    }
                }

                const element = new TestElement();
                expect(element).toHaveProperty('myCustomProp1');
                expect(element).toHaveProperty('myCustomProp2');
                expect(element).toHaveProperty('myCustomProp3');
                expect(element).toHaveProperty('myCustomProp4');
                expect(element).not.toHaveProperty('myCustomProp5');
                expect(_forceUpdate).not.toHaveBeenCalled();

                element.myCustomProp1 = 'Hello';
                element.forceUpdate();
                expect(element).toHaveProperty('textContent', 'Hello');
            });

            it('should setup properties for extended components (js over ts)', () => {
                @DNA.customElement('test-component-9')
                class BaseElement extends DNA.Component {
                    static get properties(): Record<string, DNA.PropertyConfig> {
                        return {
                            myCustomProp1: {
                                attribute: 'custom-prop',
                            },
                        };
                    }

                    declare myCustomProp1: string;

                    @DNA.property()
                    myCustomProp2 = '';

                    @DNA.property()
                    myCustomProp3 = '';

                    render() {
                        return this.myCustomProp1;
                    }
                }

                const _forceUpdate = vi.fn();
                const TestElement = DNA.define(
                    'test-component-10',
                    class TestElement extends BaseElement {
                        static get properties() {
                            return {
                                myCustomProp4: {
                                    type: String,
                                    defaultValue: '',
                                },
                            };
                        }

                        forceUpdate() {
                            _forceUpdate();
                            super.forceUpdate();
                        }
                    }
                );

                const element = new TestElement();
                expect(element).toHaveProperty('myCustomProp1');
                expect(element).toHaveProperty('myCustomProp2');
                expect(element).toHaveProperty('myCustomProp3');
                expect(element).toHaveProperty('myCustomProp4');
                expect(element).not.toHaveProperty('myCustomProp5');
                expect(_forceUpdate).not.toHaveBeenCalled();
                element.myCustomProp1 = 'Hello';
                element.forceUpdate();
                expect(element).toHaveProperty('textContent', 'Hello');
            });

            it('should connect already connected nodes', () => {
                let connected = false;

                wrapper.innerHTML = '<test-component-11></test-component-11>';
                expect(connected).toBe(false);
                DNA.define(
                    'test-component-11',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connected = true;
                        }
                    }
                );
                window.customElements.upgrade(wrapper);
                expect(connected).toBe(true);
            });

            it('should setup component via innerHTML', () => {
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            myCustomProp1: {
                                attribute: 'custom-prop',
                            },
                        };
                    }

                    declare myCustomProp1: string;

                    render() {
                        return (
                            <div>
                                <slot />
                            </div>
                        );
                    }
                }
                DNA.define('test-component-12', TestElement);

                wrapper.innerHTML = '<test-component-12 custom-prop="test"><span>test</span></test-component-12>';
                const element = wrapper.children[0] as TestElement;
                expect(element).toBeInstanceOf(DNA.Component);
                expect(element).toHaveProperty('is', 'test-component-12');
                expect(element).toHaveProperty('tagName', 'TEST-COMPONENT-12');
                expect(element).toHaveProperty('myCustomProp1', 'test');
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes).toHaveLength(1);
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'SPAN');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('textContent', 'test');
            });

            it('should setup nested component via innerHTML', () => {
                class TestElement extends DNA.Component {
                    render() {
                        return (
                            <div>
                                <test-component-14>
                                    <slot />
                                </test-component-14>
                            </div>
                        );
                    }
                }
                DNA.define('test-component-13', TestElement);
                DNA.define(
                    'test-component-14',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );

                wrapper.innerHTML = '<test-component-13><span>test</span></test-component-13>';
                const element = wrapper.children[0] as TestElement;
                expect(element).toBeInstanceOf(DNA.Component);
                expect(element).toHaveProperty('is', 'test-component-13');
                expect(element).toHaveProperty('tagName', 'TEST-COMPONENT-13');
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes).toHaveLength(1);
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'TEST-COMPONENT-14');
                expect(element.childNodes[0].childNodes[0].childNodes).toHaveLength(1);
                expect(element.childNodes[0].childNodes[0].childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes[0].childNodes[0].childNodes).toHaveLength(1);
                expect(element.childNodes[0].childNodes[0].childNodes[0].childNodes[0]).toHaveProperty(
                    'tagName',
                    'SPAN'
                );
                expect(element.childNodes[0].childNodes[0].childNodes[0].childNodes[0]).toHaveProperty(
                    'textContent',
                    'test'
                );
            });
        });

        describe('#connectedCallback|disconnectedCallback', () => {
            it('should connect on appendChild and disconnect on removeChild', async () => {
                class TestElement extends DNA.Component {
                    spyConnectedCallback = vi.fn();
                    spyDisconnectedCallback = vi.fn();

                    connectedCallback() {
                        super.connectedCallback();
                        this.spyConnectedCallback();
                    }
                    disconnectedCallback() {
                        super.disconnectedCallback();
                        this.spyDisconnectedCallback();
                    }
                }

                const TestElement1 = DNA.define('test-component-15', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-16', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                expect(custom.spyConnectedCallback).not.toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(custom);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.removeChild(custom);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyDisconnectedCallback).toHaveBeenCalled();

                const builtin = new TestElement2();
                expect(builtin.spyConnectedCallback).not.toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(builtin);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.removeChild(builtin);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyDisconnectedCallback).toHaveBeenCalled();
            });

            it('should connect on replaceChild', async () => {
                class TestElement extends DNA.Component {
                    spyConnectedCallback = vi.fn();
                    spyDisconnectedCallback = vi.fn();

                    connectedCallback() {
                        super.connectedCallback();
                        this.spyConnectedCallback();
                    }

                    disconnectedCallback() {
                        super.disconnectedCallback();
                        this.spyDisconnectedCallback();
                    }
                }

                const TestElement1 = DNA.define('test-component-17', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-18', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                const child = document.createElement('div');
                wrapper.appendChild(child);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).not.toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.replaceChild(custom, child);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.replaceChild(child, custom);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).toHaveBeenCalled();
                expect(custom.spyConnectedCallback).toHaveBeenCalledOnce();
                expect(custom.spyDisconnectedCallback).toHaveBeenCalledOnce();

                const builtin = new TestElement2();
                const child2 = document.createElement('div');
                wrapper.appendChild(child2);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).not.toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.replaceChild(builtin, child2);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.replaceChild(child2, builtin);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).toHaveBeenCalled();
                expect(builtin.spyConnectedCallback).toHaveBeenCalledOnce();
                expect(builtin.spyDisconnectedCallback).toHaveBeenCalledOnce();
            });

            it('should connect on insertBefore', async () => {
                class TestElement extends DNA.Component {
                    spyConnectedCallback = vi.fn();
                    spyDisconnectedCallback = vi.fn();

                    connectedCallback() {
                        super.connectedCallback();
                        this.spyConnectedCallback();
                    }

                    disconnectedCallback() {
                        super.disconnectedCallback();
                        this.spyDisconnectedCallback();
                    }
                }

                const TestElement1 = DNA.define('test-component-19', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-20', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                const child = document.createElement('div');
                wrapper.appendChild(child);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).not.toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.insertBefore(custom, child);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.insertBefore(child, custom);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).toHaveBeenCalledOnce();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();

                const builtin = new TestElement2();
                const child2 = document.createElement('div');
                wrapper.appendChild(child2);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).not.toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.insertBefore(builtin, child2);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.insertBefore(child2, builtin);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).toHaveBeenCalledOnce();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
            });

            it('should connect if not moved', async () => {
                class TestElement extends DNA.Component {
                    spyConnectedCallback = vi.fn();
                    spyDisconnectedCallback = vi.fn();

                    connectedCallback() {
                        super.connectedCallback();
                        this.spyConnectedCallback();
                    }

                    disconnectedCallback() {
                        super.disconnectedCallback();
                        this.spyDisconnectedCallback();
                    }
                }

                const TestElement1 = DNA.define('test-component-21', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-22', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                expect(custom.spyConnectedCallback).not.toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(custom);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).toHaveBeenCalled();
                expect(custom.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(custom);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyConnectedCallback).toHaveBeenCalledTimes(2);
                expect(custom.spyDisconnectedCallback).toHaveBeenCalledOnce();

                const builtin = new TestElement2();
                expect(builtin.spyConnectedCallback).not.toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(builtin);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).toHaveBeenCalled();
                expect(builtin.spyDisconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(builtin);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyConnectedCallback).toHaveBeenCalledTimes(2);
                expect(builtin.spyDisconnectedCallback).toHaveBeenCalledOnce();
            });

            it('should render when connected', async () => {
                class TestElement extends DNA.Component {
                    render() {
                        return <h1>test</h1>;
                    }
                }

                const TestElement1 = DNA.define('test-component-23', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-24', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                expect(custom.innerHTML).toBe('');
                wrapper.appendChild(custom);
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.innerHTML).toBe('<h1>test</h1>');

                const builtin = new TestElement2();
                expect(builtin.innerHTML).toBe('');
                wrapper.appendChild(builtin);
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.innerHTML).toBe('<h1>test</h1>');
            });

            it('should connect only once when polyfilled', async () => {
                const spyConnectedCallback = vi.fn();

                DNA.define(
                    'test-component-80',
                    class extends DNA.HTML.Button {
                        connectedCallback(): void {
                            super.connectedCallback();
                            spyConnectedCallback();
                        }
                    },
                    {
                        extends: 'button',
                    }
                );

                const TestElement = DNA.define(
                    'test-component-81',
                    class extends DNA.Component {
                        render() {
                            return (
                                <button
                                    type="button"
                                    is="test-component-80">
                                    test
                                </button>
                            );
                        }
                    },
                    {
                        extends: 'article',
                    }
                );

                const element = new TestElement();
                expect(spyConnectedCallback).not.toHaveBeenCalled();

                wrapper.appendChild(element);

                // Wait for the connectedCallback to be called for polyfilled elements
                await new Promise((resolve) => setTimeout(resolve, 100));

                expect(spyConnectedCallback).toHaveBeenCalledOnce();
            });
        });

        describe('childListChangedCallback', () => {
            it('should trigger once, when connected', () => {
                const spyChildListChangedCallback = vi.fn();
                const TestElement = DNA.define(
                    'test-component-76',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            spyChildListChangedCallback();
                        }
                    }
                );

                const element = new TestElement();
                element.appendChild(document.createElement('div'));
                expect(spyChildListChangedCallback).not.toHaveBeenCalled();

                wrapper.appendChild(element);
                expect(spyChildListChangedCallback).toHaveBeenCalledOnce();
            });

            describe('upgrade order', () => {
                const defineTestElement = (name: string, builtin?: 'a') => {
                    const calls: string[] = [];
                    const Base = (builtin ? DNA.HTML.Anchor : DNA.Component) as typeof DNA.Component;
                    const TestElement = DNA.define(
                        name,
                        class extends Base {
                            static get properties() {
                                return { plain: { type: Boolean, defaultValue: false } };
                            }

                            declare plain: boolean;

                            attributeChangedCallback(
                                attrName: string,
                                oldValue: string | null,
                                newValue: string | null
                            ) {
                                super.attributeChangedCallback(attrName, oldValue, newValue);
                                if (attrName === 'plain') {
                                    calls.push('attribute');
                                }
                            }

                            connectedCallback() {
                                calls.push('connected');
                                super.connectedCallback();
                            }

                            childListChangedCallback() {
                                calls.push(`children ${this.plain} ${this.childNodesBySlot().length}`);
                                super.childListChangedCallback();
                            }

                            render() {
                                calls.push(`render ${this.plain}`);
                                return <slot />;
                            }
                        },
                        builtin && { extends: builtin }
                    );

                    return { calls, TestElement };
                };

                const ORDER = ['attribute', 'connected', 'children true 1', 'render true'];

                it('should read the attributes before the children when created by code', () => {
                    const { calls, TestElement } = defineTestElement('test-component-upgrade-1');
                    const element = new TestElement();
                    element.setAttribute('plain', '');
                    element.appendChild(document.createElement('span'));
                    wrapper.appendChild(element);

                    expect(calls).toEqual(ORDER);
                });

                it('should read the attributes before the children when written in the HTML', () => {
                    const { calls } = defineTestElement('test-component-upgrade-2');
                    wrapper.innerHTML = '<test-component-upgrade-2 plain=""><span></span></test-component-upgrade-2>';

                    expect(calls).toEqual(ORDER);
                });

                it('should read the attributes before the children when defined after the HTML', () => {
                    wrapper.innerHTML = '<test-component-upgrade-3 plain=""><span></span></test-component-upgrade-3>';
                    const { calls } = defineTestElement('test-component-upgrade-3');

                    expect(calls).toEqual(ORDER);
                });

                it('should read the attributes before the children of a builtin element', () => {
                    const { calls } = defineTestElement('test-component-upgrade-4', 'a');
                    wrapper.innerHTML = '<a is="test-component-upgrade-4" plain=""><span></span></a>';

                    expect(calls).toEqual(ORDER);
                });

                it('should read the attributes before the children of a builtin element defined after the HTML', () => {
                    wrapper.innerHTML = '<a is="test-component-upgrade-5" plain=""><span></span></a>';
                    const { calls } = defineTestElement('test-component-upgrade-5', 'a');

                    expect(calls).toEqual(ORDER);
                });
            });

            describe('forced updates during the upgrade', () => {
                const defineTestElement = (name: string, hook: 'initialize' | 'attribute') => {
                    const forceUpdate = vi.fn((element: DNA.ComponentInstance) => element.forceUpdate());
                    DNA.define(
                        name,
                        class extends DNA.Component {
                            static get properties() {
                                return {
                                    plain: {
                                        type: Boolean,
                                        observe(this: DNA.ComponentInstance) {
                                            if (hook === 'attribute') {
                                                forceUpdate(this);
                                            }
                                        },
                                    },
                                };
                            }

                            initialize() {
                                super.initialize();
                                if (hook === 'initialize') {
                                    forceUpdate(this);
                                }
                            }

                            render() {
                                return (
                                    <div>
                                        <slot />
                                    </div>
                                );
                            }
                        }
                    );

                    return forceUpdate;
                };

                it.for([
                    ['initialize', 'test-component-force-1'],
                    ['attribute', 'test-component-force-2'],
                ] as const)('should keep the children when written in the HTML (%s)', ([hook, name]) => {
                    const forceUpdate = defineTestElement(name, hook);
                    wrapper.innerHTML = `<${name} plain="">text</${name}>`;

                    expect(forceUpdate).toHaveBeenCalledOnce();
                    expect(wrapper.children[0].innerHTML).toBe('<div>text</div>');
                });

                it.for([
                    ['initialize', 'test-component-force-3'],
                    ['attribute', 'test-component-force-4'],
                ] as const)('should keep the children when defined after the HTML (%s)', ([hook, name]) => {
                    wrapper.innerHTML = `<${name} plain="">text</${name}>`;
                    const forceUpdate = defineTestElement(name, hook);

                    expect(forceUpdate).toHaveBeenCalledOnce();
                    expect(wrapper.children[0].innerHTML).toBe('<div>text</div>');
                });
            });

            it('should invoke when a node has been added', () => {
                const spyChildListChangedCallback = vi.fn();
                const TestElement = DNA.define(
                    'test-component-77',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            spyChildListChangedCallback();
                        }
                    }
                );

                const element = new TestElement();
                expect(spyChildListChangedCallback).not.toHaveBeenCalled();

                wrapper.appendChild(element);
                expect(spyChildListChangedCallback).toHaveBeenCalledOnce();

                element.appendChild(document.createElement('div'));
                expect(spyChildListChangedCallback).toHaveBeenCalledTimes(2);
            });

            it('should invoke when a node has been removed', () => {
                const spyChildListChangedCallback = vi.fn();
                const TestElement = DNA.define(
                    'test-component-78',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            spyChildListChangedCallback();
                        }
                    }
                );

                const element = new TestElement();
                const child = document.createElement('div');
                element.appendChild(child);
                expect(spyChildListChangedCallback).not.toHaveBeenCalled();

                wrapper.appendChild(element);
                expect(spyChildListChangedCallback).toHaveBeenCalledOnce();

                element.removeChild(child);
                expect(spyChildListChangedCallback).toHaveBeenCalledTimes(2);
            });

            it('should when the component has been upgraded', () => {
                const spyChildListChangedCallback = vi.fn();
                class TestElement extends DNA.Component {
                    childListChangedCallback() {
                        super.childListChangedCallback();
                        spyChildListChangedCallback();
                    }
                }

                const element = document.createElement('test-component-79') as TestElement;
                expect(spyChildListChangedCallback).not.toHaveBeenCalled();

                wrapper.appendChild(element);
                expect(spyChildListChangedCallback).not.toHaveBeenCalled();

                element.appendChild(document.createElement('div'));
                expect(spyChildListChangedCallback).not.toHaveBeenCalled();

                DNA.define('test-component-79', TestElement);
                window.customElements.upgrade(wrapper);

                expect(spyChildListChangedCallback).toHaveBeenCalledOnce();
            });

            it('should trigger once for all the nodes changed by a render', () => {
                const childrenAtChange: number[] = [];
                const renders = vi.fn();
                const TestElement = DNA.define(
                    'test-component-children-render',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            // the children are already rendered
                            childrenAtChange.push(this.querySelectorAll('main > p').length);
                        }
                        render() {
                            renders();
                            return DNA.html`<main><slot /></main>`;
                        }
                    }
                );
                const template = (count: number) =>
                    DNA.h(
                        TestElement.prototype.is as 'div',
                        null,
                        Array.from({ length: count }, (_, index) => DNA.h('p', null, `${index}`))
                    );

                DNA.render(template(0), wrapper);
                childrenAtChange.length = 0;
                renders.mockClear();

                DNA.render(template(5), wrapper);
                expect(childrenAtChange).toEqual([5]);
                expect(renders).toHaveBeenCalledOnce();

                DNA.render(template(2), wrapper);
                expect(childrenAtChange).toEqual([5, 2]);
                expect(renders).toHaveBeenCalledTimes(2);

                DNA.render(template(2), wrapper);
                expect(childrenAtChange).toEqual([5, 2]);
                expect(renders).toHaveBeenCalledTimes(2);
            });

            it('should trigger once for the nodes rendered directly into the component', () => {
                const spyChildListChangedCallback = vi.fn();
                const TestElement = DNA.define(
                    'test-component-children-root',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            spyChildListChangedCallback();
                        }
                    }
                );
                const element = new TestElement();
                wrapper.appendChild(element);
                spyChildListChangedCallback.mockClear();

                DNA.render([DNA.h('p', null, '1'), DNA.h('p', null, '2')], element);
                expect(spyChildListChangedCallback).toHaveBeenCalledOnce();
                expect(element.querySelectorAll('p')).toHaveLength(2);
            });

            it('should trigger once for the slotted nodes passed to an inner component', () => {
                const spyChildListChangedCallback = vi.fn();
                DNA.define(
                    'test-component-children-inner',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            spyChildListChangedCallback();
                        }
                    }
                );
                const Outer = DNA.define(
                    'test-component-children-outer',
                    class extends DNA.Component {
                        render() {
                            return DNA.html`<test-component-children-inner><slot /></test-component-children-inner>`;
                        }
                    }
                );
                const element = new Outer();
                wrapper.appendChild(element);
                spyChildListChangedCallback.mockClear();

                element.append(document.createElement('p'), document.createElement('p'), document.createElement('p'));
                expect(spyChildListChangedCallback).toHaveBeenCalledOnce();
                expect(element.querySelectorAll('test-component-children-inner > p')).toHaveLength(3);
            });

            it('should trigger once when the component is connected while its children are rendered', () => {
                const childrenAtChange: number[] = [];
                const TestElement = DNA.define(
                    'test-component-children-connected',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            childrenAtChange.push(this.querySelectorAll('main > p').length);
                        }
                        render() {
                            return DNA.html`<main><slot /></main>`;
                        }
                    }
                );
                const element = new TestElement();
                // the realm is open when the render starts, and it is closed by the connection
                const Connect = (): DNA.Template => {
                    wrapper.appendChild(element);
                    return null;
                };

                DNA.render(
                    [DNA.h('p', null, '1'), DNA.h(Connect, null), DNA.h('p', null, '2'), DNA.h('p', null, '3')],
                    element
                );
                expect(childrenAtChange).toEqual([3]);
            });

            it('should trigger for the nodes rendered before an error, and for the following changes', () => {
                const spyChildListChangedCallback = vi.fn();
                const TestElement = DNA.define(
                    'test-component-children-error',
                    class extends DNA.Component {
                        childListChangedCallback() {
                            super.childListChangedCallback();
                            spyChildListChangedCallback();
                        }
                    }
                );
                const Failing = (): DNA.Template => {
                    throw new Error('render error');
                };
                const element = new TestElement();
                wrapper.appendChild(element);
                spyChildListChangedCallback.mockClear();

                expect(() => DNA.render([DNA.h('p', null), DNA.h(Failing, null)], element)).toThrow('render error');
                expect(spyChildListChangedCallback).toHaveBeenCalledOnce();

                element.appendChild(document.createElement('div'));
                expect(spyChildListChangedCallback).toHaveBeenCalledTimes(2);
            });
        });

        describe('~isConnected', () => {
            it('return `true` if element is connected', () => {
                const TestElement = DNA.define('test-component-25', class extends DNA.Component {});
                const element = new TestElement();

                wrapper.appendChild(element);
                expect(element.isConnected).toBe(true);
            });

            it('return `false` if element is disconnected', () => {
                const TestElement = DNA.define('test-component-26', class extends DNA.Component {});
                const element = new TestElement();

                expect(element.isConnected).toBe(false);
            });
        });

        describe('#attributeChangedCallback', () => {
            it('should handle attribute changes on setAttribute', async () => {
                class TestElement extends DNA.Component {
                    static get observedAttributes() {
                        return ['title'];
                    }

                    spyAttributeChangedCallback = vi.fn();

                    attributeChangedCallback(
                        attrName: string,
                        oldValue: null | string,
                        newValue: null | string,
                        namespace?: null | string
                    ) {
                        super.attributeChangedCallback(attrName, oldValue, newValue, namespace);
                        this.spyAttributeChangedCallback(attrName, oldValue, newValue, namespace);
                    }
                }

                const TestElement1 = DNA.define('test-component-27', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-28', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                expect(custom.spyAttributeChangedCallback).not.toHaveBeenCalled();
                custom.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalled();
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalledWith('title', null, 'test', null);
                custom.setAttribute('title', 'test2');
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalledWith('title', 'test', 'test2', null);

                const builtin = new TestElement2();
                expect(builtin.spyAttributeChangedCallback).not.toHaveBeenCalled();
                builtin.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalled();
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalledWith('title', null, 'test', null);
                builtin.setAttribute('title', 'test2');
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalledWith('title', 'test', 'test2', null);
            });

            it('should handle attribute changes on removeAttribute', async () => {
                class TestElement extends DNA.Component {
                    static get observedAttributes() {
                        return ['title'];
                    }

                    spyAttributeChangedCallback = vi.fn();

                    attributeChangedCallback(
                        attrName: string,
                        oldValue: null | string,
                        newValue: null | string,
                        namespace?: null | string
                    ) {
                        super.attributeChangedCallback(attrName, oldValue, newValue, namespace);
                        this.spyAttributeChangedCallback(attrName, oldValue, newValue, namespace);
                    }
                }

                const TestElement1 = DNA.define('test-component-29', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-30', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                expect(custom.spyAttributeChangedCallback).not.toHaveBeenCalled();
                custom.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalled();
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalledWith('title', null, 'test', null);
                custom.removeAttribute('title');
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalledWith('title', 'test', null, null);

                const builtin = new TestElement2();
                expect(builtin.spyAttributeChangedCallback).not.toHaveBeenCalled();
                builtin.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalled();
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalledWith('title', null, 'test', null);
                builtin.removeAttribute('title');
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalledWith('title', 'test', null, null);
            });

            it('should handle attribute if nothing changed on setAttribute', async () => {
                class TestElement extends DNA.Component {
                    static get observedAttributes() {
                        return ['title'];
                    }

                    spyAttributeChangedCallback = vi.fn();

                    attributeChangedCallback(
                        attrName: string,
                        oldValue: null | string,
                        newValue: null | string,
                        namespace?: null | string
                    ) {
                        super.attributeChangedCallback(attrName, oldValue, newValue, namespace);
                        this.spyAttributeChangedCallback(attrName, oldValue, newValue, namespace);
                    }
                }

                const TestElement1 = DNA.define('test-component-31', class extends TestElement {});
                const TestElement2 = DNA.define('test-component-32', class extends TestElement {}, {
                    extends: 'article',
                });

                const custom = new TestElement1();
                expect(custom.spyAttributeChangedCallback).not.toHaveBeenCalled();
                custom.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalled();
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalledWith('title', null, 'test', null);
                custom.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(custom.spyAttributeChangedCallback).toHaveBeenCalledTimes(2);

                const builtin = new TestElement2();
                expect(builtin.spyAttributeChangedCallback).not.toHaveBeenCalled();
                builtin.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalled();
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalledWith('title', null, 'test', null);
                builtin.setAttribute('title', 'test');
                await new Promise((r) => setTimeout(r, 0));
                expect(builtin.spyAttributeChangedCallback).toHaveBeenCalledTimes(2);
            });

            describe('attribute and properties sync', () => {
                @DNA.customElement('test-component-33')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    any = undefined;

                    @DNA.property({ type: Boolean })
                    boolean = false;

                    @DNA.property({ type: String })
                    string = '';

                    @DNA.property({ type: Number })
                    number = 0;

                    @DNA.property({
                        type: [String, Number],
                        attribute: 'string-number',
                    })
                    stringNumber?: string | number = '';

                    @DNA.property({ type: [Object] })
                    object = {};

                    @DNA.property({ type: [Array] })
                    array = [];

                    @DNA.property({
                        fromAttribute(value) {
                            return Number.parseInt(value as string, 10) * 2;
                        },
                        toAttribute(value) {
                            return `${(value as number) / 2}`;
                        },
                    })
                    convertion: string | number = '';
                }

                let element: TestElement;
                let fromAttributeSpy: Mock;
                beforeEach(() => {
                    fromAttributeSpy = vi.fn();
                    element = new TestElement();
                });

                describe('attribute to property value convertion', () => {
                    it('should handle unspecified type', () => {
                        element.setAttribute('any', '1');
                        expect(element.any).toBe(1);
                        element.setAttribute('any', 'test');
                        expect(element.any).toBe('test');
                        element.removeAttribute('any');
                        expect(element.any).toBeNull();
                    });

                    it('should handle boolean type', () => {
                        element.setAttribute('boolean', '');
                        expect(element.boolean).toBe(true);
                        element.removeAttribute('boolean');
                        expect(element.boolean).toBe(false);
                    });

                    it('should handle string type', () => {
                        element.setAttribute('string', '');
                        expect(element.string).toBe('');
                        element.setAttribute('string', 'test');
                        expect(element.string).toBe('test');
                        element.setAttribute('string', '1234');
                        expect(element.string).toBe('1234');
                        element.setAttribute('string', '{"test":1}');
                        expect(element.string).toBe('{"test":1}');
                        element.setAttribute('string', '[1]');
                        expect(element.string).toBe('[1]');
                        element.removeAttribute('string');
                        expect(element.string).toBeNull();
                    });

                    it('should handle number type', () => {
                        element.setAttribute('number', '1234');
                        expect(element.number).toBe(1234);
                        element.setAttribute('number', '-1234');
                        expect(element.number).toBe(-1234);
                        element.setAttribute('number', '1234.1234');
                        expect(element.number).toBe(1234.1234);
                        element.removeAttribute('number');
                        expect(element.number).toBeNull();
                    });

                    it('should handle string/number type', () => {
                        element.setAttribute('string-number', '');
                        expect(element.stringNumber).toBe('');
                        element.setAttribute('string-number', 'test');
                        expect(element.stringNumber).toBe('test');
                        element.setAttribute('string-number', '1234');
                        expect(element.stringNumber).toBe(1234);
                        element.setAttribute('string-number', '{"test":1}');
                        expect(element.stringNumber).toBe('{"test":1}');
                        element.setAttribute('string-number', '[1]');
                        expect(element.stringNumber).toBe('[1]');
                        element.removeAttribute('string-number');
                        expect(element.stringNumber).toBeNull();
                    });

                    it('should handle object type', () => {
                        element.setAttribute('object', '{}');
                        expect(element.object).toStrictEqual({});
                        element.setAttribute('object', '{"test":1}');
                        expect(element.object).toStrictEqual({ test: 1 });
                        element.removeAttribute('object');
                        expect(element.object).toBeNull();
                    });

                    it('should handle array type', () => {
                        element.setAttribute('array', '[]');
                        expect(element.array).toStrictEqual([]);
                        element.setAttribute('array', '[1]');
                        expect(element.array).toStrictEqual([1]);
                        element.removeAttribute('array');
                        expect(element.array).toBeNull();
                    });

                    it('should convert using configuration', () => {
                        element.setAttribute('convertion', '2');
                        expect(element.convertion).toBe(4);
                    });
                });

                describe('property to attribute value convertion', () => {
                    it('should convert using configuration', () => {
                        element.convertion = 4;
                        expect(element.getAttribute('convertion')).toBe('2');
                    });

                    it('should not convert attribute if set by property', () => {
                        element.convertion = 4;
                        expect(fromAttributeSpy).not.toHaveBeenCalled();
                    });
                });
            });
        });

        describe('#propertyChangedCallback/stateChangedCallback', () => {
            it('should handle property changes on assignment', () => {
                const propertyChangedCallback = vi.fn();

                @DNA.customElement('test-component-34')
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            age: {
                                type: [Number],
                            },
                        };
                    }

                    declare age: number;

                    @DNA.property({ type: [String], attribute: false })
                    title: string;

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.title = '';
                    }

                    propertyChangedCallback<P extends keyof this>(
                        propertyName: P,
                        oldValue: this[P] | undefined,
                        newValue: this[P]
                    ) {
                        super.propertyChangedCallback(propertyName, oldValue, newValue);
                        propertyChangedCallback(propertyName, oldValue, newValue);
                    }
                }

                const element = new TestElement();
                expect(propertyChangedCallback).not.toHaveBeenCalled();
                element.title = 'test';
                expect(propertyChangedCallback).toHaveBeenCalled();
                expect(propertyChangedCallback).toHaveBeenCalledWith('title', '', 'test');
                element.title = 'test2';
                expect(propertyChangedCallback).toHaveBeenCalledWith('title', 'test', 'test2');
                element.age = 42;
                expect(propertyChangedCallback).toHaveBeenCalledWith('age', undefined, 42);
                element.setAttribute('title', 'test');
                expect(propertyChangedCallback).toHaveBeenCalledTimes(3);
            });

            it('should handle state property changes on assignment', () => {
                const stateChangedCallback = vi.fn();

                @DNA.customElement('test-component-35')
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            age: {
                                type: [Number],
                                state: true,
                            },
                        };
                    }

                    declare age: number;

                    @DNA.state({ type: [String], attribute: false })
                    title: string;

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.title = '';
                    }

                    stateChangedCallback<P extends keyof this>(
                        propertyName: P,
                        oldValue: this[P] | undefined,
                        newValue: this[P]
                    ) {
                        super.stateChangedCallback(propertyName, oldValue, newValue);
                        stateChangedCallback(propertyName, oldValue, newValue);
                    }
                }

                const element = new TestElement();
                expect(stateChangedCallback).not.toHaveBeenCalled();
                element.title = 'test';
                expect(stateChangedCallback).toHaveBeenCalled();
                expect(stateChangedCallback).toHaveBeenCalledWith('title', '', 'test');
                element.title = 'test2';
                expect(stateChangedCallback).toHaveBeenCalledWith('title', 'test', 'test2');
                element.age = 42;
                expect(stateChangedCallback).toHaveBeenCalledWith('age', undefined, 42);
                element.setAttribute('title', 'test');
                expect(stateChangedCallback).toHaveBeenCalledTimes(3);
            });

            it('should not loop on connection assignement', async () => {
                const propertyChangedCallback = vi.fn();
                wrapper.innerHTML = `<section is="test-component-36" page="1"></section>`;
                const element = wrapper.children[0];
                DNA.define(
                    'test-component-36',
                    class TestElement extends DNA.Component {
                        static get properties() {
                            return {
                                page: {
                                    type: Number,
                                },
                            };
                        }

                        declare page: number;

                        connectedCallback() {
                            super.connectedCallback();
                            this.page = 2;
                        }

                        propertyChangedCallback<P extends keyof this>(
                            propertyName: P,
                            oldValue: this[P] | undefined,
                            newValue: this[P]
                        ) {
                            super.propertyChangedCallback(propertyName, oldValue, newValue);
                            propertyChangedCallback(propertyName, oldValue, newValue);
                        }
                    },
                    {
                        extends: 'section',
                    }
                );
                window.customElements.upgrade(element);
                await new Promise((r) => setTimeout(r, 0));

                expect(propertyChangedCallback).toHaveBeenCalled();
                expect(propertyChangedCallback).toHaveBeenCalledWith('page', 1, 2);
                expect(propertyChangedCallback).toHaveBeenCalledTimes(2);
            });

            it('should NOT handle property changes on delete', () => {
                const propertyChangedCallback = vi.fn((name, old, value) => [name, old, value]);

                @DNA.customElement('test-component-37')
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            age: {
                                type: [Number],
                            },
                        };
                    }

                    declare age: number;

                    @DNA.property()
                    title: string;

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.title = '';
                    }

                    propertyChangedCallback<P extends keyof this>(
                        propertyName: P,
                        oldValue: this[P] | undefined,
                        newValue: this[P]
                    ) {
                        super.propertyChangedCallback(propertyName, oldValue, newValue);
                        propertyChangedCallback(propertyName, oldValue, newValue);
                    }
                }

                const element = new TestElement();
                expect(propertyChangedCallback).not.toHaveBeenCalled();
                element.title = 'test';
                expect(propertyChangedCallback).toHaveBeenCalled();
                expect(propertyChangedCallback).toHaveBeenCalledWith('title', '', 'test');
                // @ts-expect-error
                // biome-ignore lint/performance/noDelete: Here we are testing delete
                delete element.title;
                expect(propertyChangedCallback).toHaveBeenCalledOnce();
            });

            it('should should re-render on property changes', () => {
                @DNA.customElement('test-component-38')
                class TestElement extends DNA.Component {
                    @DNA.property({ type: [String] })
                    title: string;

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.title = '';
                    }

                    render() {
                        return <h1>{this.title}</h1>;
                    }
                }

                const element = wrapper.appendChild(new TestElement());
                expect(element.innerHTML).toBe('<h1></h1>');
                element.title = 'test';
                expect(element.innerHTML).toBe('<h1>test</h1>');
            });

            it('should should re-render once using assign', () => {
                const spy = vi.fn();

                @DNA.customElement('test-component-39')
                class TestElement extends DNA.Component {
                    @DNA.property({ type: [String] })
                    title: string;

                    @DNA.property({ type: [String] })
                    description: string;

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.title = '';
                        this.description = '';
                    }

                    render() {
                        spy();
                        return (
                            <>
                                <h1>{this.title}</h1>
                                <h2>{this.description}</h2>
                            </>
                        );
                    }
                }

                const element = wrapper.appendChild(new TestElement());
                expect(element.innerHTML).toBe('<h1></h1><h2></h2>');
                element.assign({
                    title: 'test',
                    description: 'test',
                });
                expect(element.innerHTML).toBe('<h1>test</h1><h2>test</h2>');
                expect(spy).toHaveBeenCalledTimes(2);
            });

            it('should should re-render once using assign inside rendering cycle', () => {
                const spy = vi.fn();

                @DNA.customElement('test-component-40')
                class TestElement extends DNA.Component {
                    @DNA.property({ type: [String] })
                    title: string;

                    @DNA.property({ type: [String] })
                    description: string;

                    constructor(node?: HTMLElement) {
                        super(node);
                        this.title = '';
                        this.description = '';
                    }

                    render() {
                        spy();
                        const tpl = (
                            <>
                                <h1>{this.title}</h1>
                                <h2>{this.description}</h2>
                            </>
                        );
                        if (!this.title) {
                            this.assign({
                                title: 'test',
                                description: 'test',
                            });
                        }
                        return tpl;
                    }
                }

                const element = wrapper.appendChild(new TestElement());
                expect(element.innerHTML).toBe('<h1>test</h1><h2>test</h2>');
                expect(spy).toHaveBeenCalledTimes(2);
            });

            it('should render only once after construction', () => {
                const callback = vi.fn();

                @DNA.customElement('test-component-41')
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            author: String,
                            date: {
                                type: Date,
                                defaultValue: new Date(0),
                            },
                        };
                    }

                    @DNA.property()
                    title = '';

                    @DNA.property()
                    description = '';

                    @DNA.property()
                    body = 'Test';

                    declare author: string;
                    declare date: Date;

                    render() {
                        callback();
                        return (
                            <>
                                <div>{this.title}</div>
                                <div>{this.description}</div>
                                <div>{this.body}</div>
                                <div>{this.author}</div>
                                <div>{this.date.getTime()}</div>
                            </>
                        );
                    }
                }

                expect(callback).not.toHaveBeenCalled();
                const element = wrapper.appendChild(new TestElement());
                element.title = 'Test';
                element.description = 'Test';
                element.author = 'Test';
                expect(callback).toHaveBeenCalledTimes(4);
                expect(element.innerHTML).toBe(
                    '<div>Test</div><div>Test</div><div>Test</div><div>Test</div><div>0</div>'
                );
            });

            it('should NOT handle property if nothing changed on assignment', () => {
                const propertyChangedCallback = vi.fn();

                @DNA.customElement('test-component-42')
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            age: {
                                type: [Number],
                            },
                        };
                    }

                    declare age: number;

                    @DNA.property({ type: [String] })
                    title = '';

                    propertyChangedCallback<P extends keyof this>(
                        propertyName: P,
                        oldValue: this[P] | undefined,
                        newValue: this[P]
                    ) {
                        super.propertyChangedCallback(propertyName, oldValue, newValue);
                        propertyChangedCallback(propertyName, oldValue, newValue);
                    }
                }

                const element = new TestElement();
                expect(propertyChangedCallback).not.toHaveBeenCalled();
                element.title = 'test';
                expect(propertyChangedCallback).toHaveBeenCalled();
                expect(propertyChangedCallback).toHaveBeenCalledWith('title', '', 'test');
                element.title = 'test';
                expect(propertyChangedCallback).toHaveBeenCalledOnce();
            });

            it('should dispatch custom event', () => {
                const callback1 = vi.fn();
                const callback2 = vi.fn();

                @DNA.customElement('test-component-43')
                class TestElement extends DNA.Component {
                    static get properties() {
                        return {
                            age: {
                                type: [Number],
                                event: true,
                                defaultValue: 20,
                            },
                        };
                    }

                    declare age: number;

                    @DNA.property({ event: 'titleupdate' })
                    title = '';
                }

                const element = new TestElement();
                element.addEventListener('agechange', (event) =>
                    callback1(
                        event.type,
                        (event as CustomEvent).detail.oldValue,
                        (event as CustomEvent).detail.newValue
                    )
                );
                element.addEventListener('titleupdate', (event) =>
                    callback2(
                        event.type,
                        (event as CustomEvent).detail.oldValue,
                        (event as CustomEvent).detail.newValue
                    )
                );
                expect(callback1).not.toHaveBeenCalled();
                expect(callback2).not.toHaveBeenCalled();
                element.age = 25;
                expect(callback1).toHaveBeenCalled();
                expect(callback2).not.toHaveBeenCalled();
                expect(callback1).toHaveBeenCalledWith('agechange', 20, 25);
                element.title = 'Test';
                expect(callback2).toHaveBeenCalled();
                expect(callback2).toHaveBeenCalledWith('titleupdate', '', 'Test');
            });
        });

        describe('#textContent', () => {
            it('should retrieve whole textContent', () => {
                const TestElement = DNA.define(
                    'test-component-44',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot /> inner text
                                </div>
                            );
                        }
                    }
                );
                const element = wrapper.appendChild(new TestElement());
                element.textContent = 'Test';
                expect(element).toHaveProperty('textContent', 'Test inner text');
            });

            it('should set slot text using textContent setter', () => {
                const TestElement = DNA.define(
                    'test-component-45',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );
                const element = new TestElement();
                element.textContent = 'Test';
                wrapper.appendChild(element);
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0]).toHaveProperty('textContent', 'Test');
            });
        });

        describe('#innerHTML', () => {
            it('should retrieve whole innerHTML', () => {
                const TestElement = DNA.define(
                    'test-component-46',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot /> inner text
                                </div>
                            );
                        }
                    }
                );
                const element = wrapper.appendChild(new TestElement());
                element.innerHTML = '<span>Test</span>';
                expect(element.innerHTML.indexOf('<div>')).toBe(0);
                expect(element.innerHTML.indexOf('<span>Test</span>')).not.toBe(-1);
            });

            it('should set slot text using innerHTML setter', () => {
                const TestElement = DNA.define(
                    'test-component-47',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );
                const element = wrapper.appendChild(new TestElement());
                element.innerHTML = '<span>Test</span>';
                expect(element.children).toHaveLength(1);
                expect(element.children[0]).toHaveProperty('tagName', 'DIV');
                expect(element.children[0].children[0]).toHaveProperty('tagName', 'SPAN');
                expect(element.children[0].children[0]).toHaveProperty('textContent', 'Test');
            });
        });

        describe('#appendChild', () => {
            it('should append and connect child', () => {
                const connectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-48', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-49',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child = new TestChild();
                expect(connectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                element.appendChild(child);
                expect(connectedCallback).toHaveBeenCalled();
                element.appendChild(child);
                expect(connectedCallback).toHaveBeenCalledOnce();
            });

            it('should move and connect a child from a parent', () => {
                const connectedCallback = vi.fn();
                const disconnectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-50', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-51',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                        disconnectedCallback() {
                            super.disconnectedCallback();
                            disconnectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child = new TestChild();

                expect(connectedCallback).not.toHaveBeenCalled();
                expect(disconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                wrapper.appendChild(child);
                expect(connectedCallback).toHaveBeenCalled();
                expect(disconnectedCallback).not.toHaveBeenCalled();
                element.appendChild(child);
                expect(connectedCallback).toHaveBeenCalledTimes(2);
                expect(disconnectedCallback).toHaveBeenCalled();
            });

            it('should render default slot', () => {
                const TestElement = DNA.define(
                    'test-component-52',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot>
                                        <span>Test</span>
                                    </slot>
                                </div>
                            );
                        }
                    }
                );
                const element = wrapper.appendChild(new TestElement());
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'SPAN');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('textContent', 'Test');
            });

            it('should append slot item', () => {
                const TestElement = DNA.define(
                    'test-component-53',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot>
                                        <span>Test</span>
                                    </slot>
                                </div>
                            );
                        }
                    }
                );
                const element = wrapper.appendChild(new TestElement());
                element.appendChild(document.createElement('span'));
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'SPAN');
            });
        });

        describe('#removeChild', () => {
            it('should remove and disconnect a child', () => {
                const disconnectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-54', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-55',
                    class extends DNA.Component {
                        disconnectedCallback() {
                            super.disconnectedCallback();
                            disconnectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child = new TestChild();

                expect(disconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                element.appendChild(child);
                expect(disconnectedCallback).not.toHaveBeenCalled();
                element.removeChild(child);
                expect(disconnectedCallback).toHaveBeenCalled();
            });

            it('should remove slot item', () => {
                const TestElement = DNA.define(
                    'test-component-56',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );
                const element = new TestElement();
                const span = document.createElement('span');
                wrapper.appendChild(element);
                element.appendChild(span);
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'SPAN');
                element.removeChild(span);
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes).toHaveLength(0);
            });
        });

        describe('children moved elsewhere', () => {
            const TestElement = DNA.define(
                'test-component-moved-children',
                class extends DNA.Component {
                    render() {
                        return (
                            <div class="content">
                                <slot />
                            </div>
                        );
                    }
                }
            );
            // it renders its children in the light DOM of another component
            const TestWrapper = DNA.define(
                'test-component-moved-wrapper',
                class extends DNA.Component {
                    static get properties() {
                        return { wrapped: { type: Boolean } };
                    }
                    declare wrapped: boolean;

                    render() {
                        return this.wrapped ? (
                            <test-component-moved-children>
                                <slot />
                            </test-component-moved-children>
                        ) : (
                            <p>
                                <slot />
                            </p>
                        );
                    }
                }
            );

            let element: InstanceType<typeof TestElement>;
            let other: HTMLElement;
            let first: HTMLElement;
            let second: HTMLElement;

            beforeEach(() => {
                element = new TestElement();
                other = document.createElement('div');
                other.appendChild(document.createElement('i'));
                first = document.createElement('span');
                second = document.createElement('b');
                wrapper.append(element, other);
                element.append(first, second);
            });

            const sibling = () => other.firstChild as HTMLElement;
            const moves: [string, () => unknown][] = [
                ['appendChild', () => other.appendChild(first)],
                ['insertBefore', () => other.insertBefore(first, sibling())],
                ['replaceChild', () => other.replaceChild(first, sibling())],
                ['append', () => other.append(first)],
                ['prepend', () => other.prepend(first)],
                ['replaceChildren', () => other.replaceChildren(first)],
                ['before', () => sibling().before(first)],
                ['after', () => sibling().after(first)],
                ['replaceWith', () => sibling().replaceWith(first)],
                ['insertAdjacentElement', () => sibling().insertAdjacentElement('afterend', first)],
            ];
            if ('moveBefore' in Element.prototype) {
                moves.push([
                    'moveBefore',
                    () => (other as HTMLElement & { moveBefore: Node['insertBefore'] }).moveBefore(first, sibling()),
                ]);
            }

            it.each(moves)('should release a child moved with `%s`', (_name, move) => {
                const callback = vi.spyOn(element, 'childListChangedCallback');
                move();
                expect(first.parentNode).toBe(other);
                expect(callback).toHaveBeenCalledOnce();
                expect(element.slotChildNodes).toEqual([second]);
                expect(element.querySelector('.content')?.childNodes).toHaveLength(1);

                element.prepend(first);
                expect(other.contains(first)).toBe(false);
                expect(element.slotChildNodes).toEqual([first, second]);
                expect(Array.from(element.querySelector('.content')?.childNodes ?? [])).toEqual([first, second]);
            });

            it.each<[string, () => unknown]>([
                ['append', () => other.append(first, second)],
                ['prepend', () => other.prepend(first, second)],
                ['replaceChildren', () => other.replaceChildren(first, second)],
                ['before', () => sibling().before(first, second)],
                ['after', () => sibling().after(first, second)],
                ['replaceWith', () => sibling().replaceWith(first, second)],
            ])('should release the children moved together with `%s`', (_name, move) => {
                const last = document.createElement('u');
                element.append(last);
                const callback = vi.spyOn(element, 'childListChangedCallback');
                move();
                expect(first.parentNode).toBe(other);
                expect(second.parentNode).toBe(other);
                expect(first.nextSibling).toBe(second);
                expect(callback).toHaveBeenCalledOnce();
                expect(element.slotChildNodes).toEqual([last]);
                expect(Array.from(element.querySelector('.content')?.childNodes ?? [])).toEqual([last]);
            });

            it.skipIf(!('moveBefore' in Element.prototype))('should add a child with `moveBefore`', () => {
                const node = sibling();
                (element as unknown as { moveBefore: Node['insertBefore'] }).moveBefore(node, second);
                expect(element.slotChildNodes).toEqual([first, node, second]);
                expect(Array.from(element.querySelector('.content')?.childNodes ?? [])).toEqual([first, node, second]);
            });

            it('should release a child moved to a fragment or to an element out of the document', () => {
                document.createDocumentFragment().append(first);
                document.createElement('div').append(second);
                expect(element.slotChildNodes).toEqual([]);
                expect(element.querySelector('.content')?.childNodes).toHaveLength(0);
            });

            it('should release a child moved to another component', () => {
                const target = new TestElement();
                target.append(first);
                expect(element.slotChildNodes).toEqual([second]);
                wrapper.append(target);
                expect(target.slotChildNodes).toEqual([first]);
                target.append(second);
                expect(element.slotChildNodes).toEqual([]);
                expect(target.slotChildNodes).toEqual([first, second]);
            });

            it('should release a child moved inside another child', () => {
                second.append(first);
                expect(first.parentNode).toBe(second);
                expect(element.slotChildNodes).toEqual([second]);

                const target = new TestElement();
                element.append(target);
                target.append(second);
                expect(element.slotChildNodes).toEqual([target]);
                expect(target.slotChildNodes).toEqual([second]);
                expect(second.parentElement).toBe(target.querySelector('.content'));
            });

            it('should keep the children when the native method throws', () => {
                const container = document.createElement('div');
                element.append(container);
                const child = document.createElement('i');
                container.append(child);
                expect(() => child.append(container)).toThrow();
                expect(element.slotChildNodes).toEqual([first, second, container]);
            });

            it('should keep the children passed to another component', () => {
                const outer = new TestWrapper();
                wrapper.append(outer);
                outer.append(first, second);
                for (const wrapped of [true, false, true]) {
                    outer.wrapped = wrapped;
                    expect(outer.slotChildNodes).toEqual([first, second]);
                    const parent = outer.querySelector(wrapped ? '.content' : 'p');
                    expect(Array.from(parent?.childNodes ?? [])).toEqual([first, second]);
                }
                const inner = outer.querySelector('test-component-moved-children') as InstanceType<typeof TestElement>;
                inner.forceUpdate();
                outer.remove();
                wrapper.append(outer);
                expect(outer.slotChildNodes).toEqual([first, second]);
                other.append(first);
                expect(outer.slotChildNodes).toEqual([second]);
                expect(outer.contains(first)).toBe(false);
            });
        });

        describe('#insertBefore', () => {
            it('should insert and connect a child before another', () => {
                const connectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-57', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-58',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child1 = new TestChild();
                const child2 = new TestChild();
                const child3 = new TestChild();

                expect(connectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                element.appendChild(child1);
                element.insertBefore(child2, child1);
                element.insertBefore(child3, child2);
                expect(element.slotChildNodes[0]).toBe(child3);
                expect(element.slotChildNodes[1]).toBe(child2);
                expect(element.slotChildNodes[2]).toBe(child1);
                expect(element.childNodes[0]).toBe(child3);
                expect(element.childNodes[1]).toBe(child2);
                expect(element.childNodes[2]).toBe(child1);
                expect(connectedCallback).toHaveBeenCalledTimes(3);
                // change nothing
                element.insertBefore(child2, child1);
                expect(element.slotChildNodes[0]).toBe(child3);
                expect(element.slotChildNodes[1]).toBe(child2);
                expect(element.slotChildNodes[2]).toBe(child1);
                expect(element.childNodes[0]).toBe(child3);
                expect(element.childNodes[1]).toBe(child2);
                expect(element.childNodes[2]).toBe(child1);
                expect(element.slotChildNodes).toHaveLength(3);
                // move up
                element.insertBefore(child1, child2);
                expect(element.slotChildNodes[0]).toBe(child3);
                expect(element.slotChildNodes[1]).toBe(child1);
                expect(element.slotChildNodes[2]).toBe(child2);
                expect(element.childNodes[0]).toBe(child3);
                expect(element.childNodes[1]).toBe(child1);
                expect(element.childNodes[2]).toBe(child2);
                // move up
                element.insertBefore(child1, child3);
                expect(element.slotChildNodes[0]).toBe(child1);
                expect(element.slotChildNodes[1]).toBe(child3);
                expect(element.slotChildNodes[2]).toBe(child2);
                expect(element.childNodes[0]).toBe(child1);
                expect(element.childNodes[1]).toBe(child3);
                expect(element.childNodes[2]).toBe(child2);
            });

            it('should move slotted children across nested realms without duplicates', () => {
                const Outer = DNA.define(
                    'test-component-regression-outer',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );
                const Inner = DNA.define('test-component-regression-inner', class extends DNA.Component {});
                const outer = new Outer();
                const inner = new Inner();
                const child1 = document.createElement('span');
                const child2 = document.createElement('span');

                wrapper.appendChild(outer);
                outer.append(inner, child1, child2);
                // move a node from the outer realm to the inner one
                inner.appendChild(child1);
                inner.appendChild(child2);
                expect(inner.slotChildNodes).toEqual([child1, child2]);
                // move it again inside the inner realm
                inner.appendChild(child1);
                expect(inner.slotChildNodes).toEqual([child2, child1]);
                inner.insertBefore(child1, child2);
                expect(inner.slotChildNodes).toEqual([child1, child2]);
                inner.prepend(child2);
                expect(inner.slotChildNodes).toEqual([child2, child1]);
            });

            it('should not drop slot children when appending strings or duplicated nodes', () => {
                const TestElement = DNA.define('test-component-regression-strings', class extends DNA.Component {});
                const element = new TestElement();
                const child1 = document.createElement('span');
                const child2 = document.createElement('span');
                const child3 = document.createElement('span');

                wrapper.appendChild(element);
                element.append(child1, child2, child3);
                element.append('text');
                expect(element.slotChildNodes).toHaveLength(4);
                expect(element.slotChildNodes.slice(0, 3)).toEqual([child1, child2, child3]);
                expect(element.slotChildNodes[3]).toHaveProperty('textContent', 'text');
                element.prepend('start');
                expect(element.slotChildNodes).toHaveLength(5);
                expect(element.slotChildNodes.slice(1, 4)).toEqual([child1, child2, child3]);
                // the same node passed twice is inserted once
                element.append(child1, child1);
                expect(element.slotChildNodes).toHaveLength(5);
                expect(element.slotChildNodes[4]).toBe(child1);
            });

            it('should insert and connect a child (and remove it from the previous parent) before another', () => {
                const connectedCallback = vi.fn();
                const disconnectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-59', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-60',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                        disconnectedCallback() {
                            super.disconnectedCallback();
                            disconnectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child1 = new TestChild();
                const child2 = new TestChild();

                expect(connectedCallback).not.toHaveBeenCalled();
                expect(disconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                wrapper.appendChild(child2);
                element.appendChild(child1);
                element.insertBefore(child2, child1);
                expect(connectedCallback).toHaveBeenCalledTimes(3);
                expect(disconnectedCallback).toHaveBeenCalledOnce();
            });

            it('should insert slot item', () => {
                const TestElement = DNA.define(
                    'test-component-61',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );
                const element = wrapper.appendChild(new TestElement());
                const span = element.appendChild(document.createElement('span'));
                const input = document.createElement('input');
                element.insertBefore(input, span);
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'INPUT');
                expect(element.childNodes[0].childNodes[1]).toHaveProperty('tagName', 'SPAN');
            });
        });

        describe('#replaceChild', () => {
            it('should reaplce and connect child in a parent', () => {
                const connectedCallback = vi.fn();
                const disconnectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-62', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-63',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                        disconnectedCallback() {
                            super.disconnectedCallback();
                            disconnectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child1 = new TestChild();
                const child2 = new TestChild();

                expect(connectedCallback).not.toHaveBeenCalled();
                expect(disconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                element.appendChild(child1);
                element.replaceChild(child2, child1);
                expect(connectedCallback).toHaveBeenCalledTimes(2);
                expect(disconnectedCallback).toHaveBeenCalledOnce();
            });

            it('should reaplce and connect a child (and remove it from the previous parent) in a parent', () => {
                const connectedCallback = vi.fn();
                const disconnectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-64', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-65',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                        disconnectedCallback() {
                            super.disconnectedCallback();
                            disconnectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child1 = new TestChild();
                const child2 = new TestChild();

                expect(connectedCallback).not.toHaveBeenCalled();
                expect(disconnectedCallback).not.toHaveBeenCalled();

                wrapper.appendChild(element);
                wrapper.appendChild(child2);
                element.appendChild(child1);
                element.replaceChild(child2, child1);
                expect(connectedCallback).toHaveBeenCalledTimes(3);
                expect(disconnectedCallback).toHaveBeenCalledTimes(2);
            });

            it('should replace slot item', () => {
                const TestElement = DNA.define(
                    'test-component-66',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );
                const element = new TestElement();
                const span = document.createElement('span');
                const input = document.createElement('input');
                wrapper.appendChild(element);
                element.appendChild(span);
                element.replaceChild(input, span);
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'INPUT');
            });
        });

        describe('#replaceChildren', () => {
            let childListChanged: Mock<() => void>;
            let element: DNA.ComponentInstance;
            let first: HTMLElement;
            let second: HTMLElement;

            const TestElement = DNA.define(
                'test-component-replace-children',
                class extends DNA.Component {
                    childListChangedCallback() {
                        super.childListChangedCallback();
                        childListChanged();
                    }

                    render() {
                        return (
                            <div>
                                <slot />
                            </div>
                        );
                    }
                }
            );

            const content = () => Array.from((element.children[0] as HTMLElement).childNodes);

            beforeEach(() => {
                childListChanged = vi.fn();
                element = new TestElement();
                first = document.createElement('span');
                second = document.createElement('input');
                element.append(first, second);
                wrapper.appendChild(element);
                childListChanged.mockClear();
            });

            it('should replace the slotted nodes and keep the rendered ones', () => {
                const root = element.children[0];
                const node = document.createElement('p');
                element.replaceChildren(node, 'text');
                expect(element.childNodes).toHaveLength(1);
                expect(element.children[0]).toBe(root);
                expect(content()).toHaveLength(2);
                expect(content()[0]).toBe(node);
                expect(content()[1]).toHaveProperty('textContent', 'text');
                expect(element.childNodesBySlot()).toEqual(content());
                expect(first.parentNode).toBeNull();
                expect(second.parentNode).toBeNull();
                expect(childListChanged).toHaveBeenCalledOnce();
            });

            it('should remove all the slotted nodes', () => {
                const root = element.children[0];
                element.replaceChildren();
                expect(element.children[0]).toBe(root);
                expect(content()).toHaveLength(0);
                expect(element.childNodesBySlot()).toHaveLength(0);
                expect(first.parentNode).toBeNull();
                expect(childListChanged).toHaveBeenCalledOnce();
            });

            it('should keep and reorder the nodes that are already slotted', () => {
                const node = document.createElement('p');
                element.replaceChildren(second, node, first);
                expect(content()).toEqual([second, node, first]);
                element.replaceChildren(first);
                expect(content()).toEqual([first]);
            });

            it('should insert the nodes of a fragment and of another component', () => {
                const other = new TestElement();
                const moved = document.createElement('p');
                other.append(moved);
                wrapper.appendChild(other);
                const fragment = document.createDocumentFragment();
                const node = document.createElement('p');
                fragment.append(node);
                element.replaceChildren(fragment, moved);
                expect(content()).toEqual([node, moved]);
                expect(other.childNodesBySlot()).toHaveLength(0);
            });

            it('should allow the removed nodes to be used again', () => {
                element.replaceChildren();
                wrapper.appendChild(first);
                expect(first.parentNode).toBe(wrapper);
                element.replaceChildren(second);
                expect(content()).toEqual([second]);
            });

            it('should replace the nodes of a disconnected component', () => {
                element.remove();
                element.replaceChildren(second);
                expect(Array.from(element.childNodes)).toEqual([second]);
                wrapper.appendChild(element);
                expect(content()).toEqual([second]);
            });
        });

        describe('#insertAdjacentElement', () => {
            it('should insert and connect a child at first position', () => {
                const connectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-67', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-68',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child1 = new TestChild();
                const child2 = new TestChild();

                expect(connectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                element.appendChild(child1);
                element.insertAdjacentElement('afterbegin', child2);
                expect(connectedCallback).toHaveBeenCalledTimes(2);
                element.insertBefore(child2, child1);
                expect(element.slotChildNodes).toHaveLength(2);
            });

            it('should insert and connect a child (and remove it from the previous parent) at last position', () => {
                const connectedCallback = vi.fn();
                const disconnectedCallback = vi.fn();
                const TestElement = DNA.define('test-component-69', class extends DNA.Component {});
                const TestChild = DNA.define(
                    'test-component-70',
                    class extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                        disconnectedCallback() {
                            super.disconnectedCallback();
                            disconnectedCallback();
                        }
                    }
                );
                const element = new TestElement();
                const child1 = new TestChild();
                const child2 = new TestChild();

                expect(connectedCallback).not.toHaveBeenCalled();
                expect(disconnectedCallback).not.toHaveBeenCalled();
                wrapper.appendChild(element);
                wrapper.appendChild(child2);
                element.appendChild(child1);
                element.insertAdjacentElement('beforeend', child2);
                expect(connectedCallback).toHaveBeenCalledTimes(3);
                expect(disconnectedCallback).toHaveBeenCalledOnce();
            });

            it('should insert slot item', () => {
                const TestElement = DNA.define(
                    'test-component-71',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                    }
                );
                const element = new TestElement();
                const span = document.createElement('span');
                const input = document.createElement('input');
                wrapper.appendChild(element);
                element.appendChild(span);
                element.insertAdjacentElement('afterbegin', input);
                expect(element.childNodes).toHaveLength(1);
                expect(element.childNodes[0]).toHaveProperty('tagName', 'DIV');
                expect(element.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'INPUT');
                expect(element.childNodes[0].childNodes[1]).toHaveProperty('tagName', 'SPAN');
            });
        });

        it('#getUniqueId', () => {
            const TestElement = DNA.define(
                'test-component-73',
                class extends DNA.Component {
                    render() {
                        return (
                            <div id={this.getUniqueId()}>
                                <div id={this.getUniqueId('child')}>Test</div>
                            </div>
                        );
                    }
                }
            );

            const element = new TestElement();
            wrapper.appendChild(element);

            const parentDiv = element.childNodes[0] as HTMLDivElement;
            const childDiv = parentDiv.childNodes[0] as HTMLDivElement;
            expect(parentDiv.id).toBe('test-component-73-1');
            expect(childDiv.id).toBe('test-component-73-1-child');
            element.requestUpdate();
            expect(parentDiv.id).toBe('test-component-73-1');
            expect(childDiv.id).toBe('test-component-73-1-child');

            const otherElement = new TestElement();
            wrapper.appendChild(otherElement);
            const otherParentDiv = otherElement.childNodes[0] as HTMLDivElement;
            const otherChildDiv = otherParentDiv.childNodes[0] as HTMLDivElement;
            expect(otherParentDiv.id).toBe('test-component-73-2');
            expect(otherChildDiv.id).toBe('test-component-73-2-child');
        });

        it('#getUniqueId should start with the id of the component', () => {
            const render = vi.fn();
            const TestElement = DNA.define(
                'test-component-unique-id-1',
                class extends DNA.Component {
                    render() {
                        render();
                        return (
                            <div id={this.getUniqueId()}>
                                <div id={this.getUniqueId('child', 'inner')}>Test</div>
                            </div>
                        );
                    }
                }
            );

            const element = new TestElement();
            element.id = 'crew';
            wrapper.appendChild(element);
            const parentDiv = element.childNodes[0] as HTMLDivElement;
            const childDiv = parentDiv.childNodes[0] as HTMLDivElement;
            expect(render).toHaveBeenCalledTimes(1);
            expect(parentDiv.id).toBe('test-component-unique-id-1-1');
            expect(childDiv.id).toBe('crew-child-inner');

            element.id = 'mission';
            expect(childDiv.id).toBe('mission-child-inner');
            expect(element.getUniqueId('child', 'inner')).toBe('mission-child-inner');
            element.setAttribute('id', 'mission');
            expect(render).toHaveBeenCalledTimes(2);

            element.removeAttribute('id');
            expect(childDiv.id).toBe('test-component-unique-id-1-1-child-inner');
            expect(parentDiv.id).toBe('test-component-unique-id-1-1');
        });

        describe('#forceUpdate', () => {
            it('should render again after an error in the render method', () => {
                const updatedCallback = vi.fn();

                @DNA.customElement('test-component-render-error-1')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    value = 'first';

                    render() {
                        if (this.value === 'error') {
                            throw new Error('render error');
                        }
                        return this.value;
                    }

                    updatedCallback() {
                        updatedCallback();
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                updatedCallback.mockClear();

                expect(() => {
                    element.value = 'error';
                }).toThrow('render error');
                expect(updatedCallback).not.toHaveBeenCalled();
                expect(element.rendering).toBe(false);

                element.value = 'second';
                expect(element.textContent).toBe('second');
                expect(updatedCallback).toHaveBeenCalledTimes(1);
            });

            it('should render again after an error in the middle of the template', () => {
                const Fail = ({ fail }: { fail: boolean }) => {
                    if (fail) {
                        throw new Error('template error');
                    }
                    return <b>ok</b>;
                };

                @DNA.customElement('test-component-render-error-2')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    fail = false;

                    render() {
                        return (
                            <>
                                <i>{String(this.fail)}</i>
                                <Fail fail={this.fail} />
                                <u>end</u>
                            </>
                        );
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(() => {
                    element.fail = true;
                }).toThrow('template error');

                element.fail = false;
                expect(element.innerHTML.replace(/<!--.*?-->/g, '')).toBe('<i>false</i><b>ok</b><u>end</u>');
            });

            it('should run the update requested by a render that failed', () => {
                @DNA.customElement('test-component-render-error-3')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    value = '';

                    @DNA.property()
                    failed = false;

                    render() {
                        if (this.value === 'error' && !this.failed) {
                            this.failed = true;
                            throw new Error('render error');
                        }
                        return this.failed ? 'failed' : this.value;
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(() => {
                    element.value = 'error';
                }).toThrow('render error');
                expect(element.textContent).toBe('failed');
            });
        });

        describe('#ready', () => {
            const states: [string, boolean, boolean][] = [];

            @DNA.customElement('test-component-ready')
            class TestElement extends DNA.Component {
                @DNA.property({ type: Boolean })
                open = false;

                connectedCallback() {
                    this.log('before');
                    super.connectedCallback();
                    this.log('connected');
                }

                disconnectedCallback() {
                    super.disconnectedCallback();
                    this.log('disconnected');
                }

                @DNA.observe('open')
                onOpenChange() {
                    this.log('open');
                }

                render() {
                    this.log('render');
                    return <slot />;
                }

                log(name: string) {
                    states.push([name, this.isConnected, this.ready]);
                }
            }

            beforeEach(() => {
                states.length = 0;
            });

            it('should be false while the attributes of the page are read', () => {
                wrapper.innerHTML = '<test-component-ready open></test-component-ready>';
                const element = wrapper.firstElementChild as TestElement;
                expect(states[0]).toEqual(['open', true, false]);
                expect(states[1]).toEqual(['before', true, false]);
                expect(states[2]).toEqual(['render', true, true]);
                expect(states.at(-1)).toEqual(['connected', true, true]);
                expect(element.ready).toBe(true);

                states.length = 0;
                element.open = false;
                expect(states[0]).toEqual(['open', true, true]);
            });

            it('should be true from the connection to the disconnection', () => {
                const element = new TestElement();
                element.open = true;
                expect(element.ready).toBe(false);
                expect(states).toEqual([['open', false, false]]);
                wrapper.appendChild(element);
                expect(element.ready).toBe(true);
                element.remove();
                expect(element.ready).toBe(false);
                expect(states.at(-1)).toEqual(['disconnected', false, false]);
                wrapper.appendChild(element);
                expect(element.ready).toBe(true);
            });

            it('should stay true when the contents are replaced', () => {
                const element = new TestElement();
                wrapper.appendChild(element);
                element.innerHTML = '<span>Text</span>';
                expect(element.ready).toBe(true);
                element.textContent = 'Text';
                expect(element.ready).toBe(true);
            });
        });

        describe('#rendering', () => {
            it('should be true only while the component renders', () => {
                const states: [string, boolean][] = [];

                @DNA.customElement('test-component-rendering-1')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    value = '';

                    render() {
                        states.push(['render', this.rendering]);
                        return this.value;
                    }

                    updatedCallback() {
                        states.push(['updated', this.rendering]);
                    }
                }

                const element = new TestElement();
                expect(element.rendering).toBe(false);
                wrapper.appendChild(element);
                expect(element.rendering).toBe(false);
                expect(new Set(states.map(String))).toEqual(new Set(['render,true', 'updated,false']));

                element.remove();
                expect(element.rendering).toBe(false);
            });

            it('should tell the events dispatched by the render from the ones of the user', () => {
                const states: boolean[] = [];

                @DNA.customElement('test-component-rendering-field')
                class TestField extends DNA.Component {
                    @DNA.property()
                    value = '';

                    propertyChangedCallback<P extends keyof this>(name: P, oldValue: this[P], newValue: this[P]) {
                        super.propertyChangedCallback(name, oldValue, newValue);
                        this.dispatchEvent('change', null, true);
                    }
                }

                @DNA.customElement('test-component-rendering-2')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    value = 'first';

                    render() {
                        return DNA.html`<test-component-rendering-field value=${this.value} />`;
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                element.addEventListener('change', () => states.push(element.rendering));

                element.value = 'second';
                expect(states).toEqual([true]);

                (element.querySelector('test-component-rendering-field') as TestField).value = 'third';
                expect(states).toEqual([true, false]);
            });

            it('should stay true when a fragment is updated during the render', () => {
                const states: boolean[] = [];
                let update: ((value: number) => void) | undefined;
                const Counter = () => {
                    const [count, setCount] = DNA.useState(0);
                    update = setCount;
                    return <b>{count}</b>;
                };

                @DNA.customElement('test-component-rendering-3')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    value = 0;

                    render() {
                        if (this.value) {
                            update?.(this.value);
                            states.push(this.rendering);
                        }
                        return <Counter />;
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                element.value = 1;
                expect(states).toEqual([true]);
                expect(element.rendering).toBe(false);
                expect(element.textContent).toBe('1');
            });
        });

        describe('nested updates', () => {
            it('should render the whole template when a fragment is updated during the render', () => {
                let update: ((value: number) => void) | undefined;
                const childListChangedCallback = vi.fn();
                const Counter = () => {
                    const [count, setCount] = DNA.useState(0);
                    update = setCount;
                    return <b>{count}</b>;
                };

                @DNA.customElement('test-component-nested-updates-1')
                class TestElement extends DNA.Component {
                    @DNA.property()
                    value = 0;

                    render() {
                        if (this.value) {
                            update?.(this.value);
                        }
                        return (
                            <>
                                <Counter />
                                {this.value ? <u>new</u> : null}
                                <i>{this.childNodesBySlot()}</i>
                            </>
                        );
                    }

                    childListChangedCallback() {
                        childListChangedCallback();
                        super.childListChangedCallback();
                    }
                }

                const element = new TestElement();
                const slotted = document.createElement('span');
                element.appendChild(slotted);
                wrapper.appendChild(element);
                childListChangedCallback.mockClear();

                element.value = 1;
                expect(element.innerHTML.replace(/<!--.*?-->/g, '')).toBe('<b>1</b><u>new</u><i><span></span></i>');
                expect(element.slotChildNodes).toEqual([slotted]);
                expect(childListChangedCallback).not.toHaveBeenCalled();
            });

            it('should handle the slotted nodes again after a nested update that throws', () => {
                @DNA.customElement('test-component-nested-updates-2')
                class TestElement extends DNA.Component {
                    render() {
                        return <i>{this.childNodesBySlot()}</i>;
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                element.realm.requestUpdate(() => {
                    expect(() =>
                        element.realm.requestUpdate(() => {
                            throw new Error('nested error');
                        })
                    ).toThrow('nested error');
                    expect(element.realm.open).toBe(true);
                });
                expect(element.realm.open).toBe(false);

                const slotted = document.createElement('span');
                element.appendChild(slotted);
                expect(element.slotChildNodes).toEqual([slotted]);
                expect(element.innerHTML).toBe('<i><span></span></i>');
            });
        });

        describe('attributes', () => {
            @DNA.customElement('test-component-72')
            class TestElement extends DNA.Component {
                static get properties() {
                    return {
                        age: {
                            type: [Number],
                        },
                    };
                }

                declare age: number;

                @DNA.property()
                title = '';

                @DNA.property({ attribute: 'alias' })
                test = '';
            }

            let element: TestElement;
            beforeEach(() => {
                element = new TestElement();
                element.title = 'DNA';
                element.age = 42;
            });

            describe('#getAttribute', () => {
                it('should get an empty attribute', () => {
                    expect(element.getAttribute('missing')).toBeNull();
                });

                it('should get a string attribute', () => {
                    expect(element.getAttribute('title')).toBe('DNA');
                });

                it('should get a numeric attribute', () => {
                    expect(element.getAttribute('age')).toBe('42');
                });
            });

            describe('#setAttribute', () => {
                it('should set an attribute', () => {
                    element.setAttribute('missing', 'DNA');
                    expect(element.getAttribute('missing')).toBe('DNA');
                });

                it('should set a string attribute and update the property', () => {
                    element.setAttribute('title', 'WebComponents');
                    expect(element.title).toBe('WebComponents');
                });

                it('should set a string attribute and update the aliased property', () => {
                    element.setAttribute('alias', 'WebComponents');
                    expect(element.test).toBe('WebComponents');
                });
            });

            describe('#hasAttribute', () => {
                it('should return `true` if element has an attribute', () => {
                    expect(element.hasAttribute('title')).toBe(true);
                });

                it('should return `false` if element has an attribute', () => {
                    expect(element.hasAttribute('missing')).toBe(false);
                });
            });

            describe('#removeAttribute', () => {
                it('should remove an attribute', () => {
                    element.removeAttribute('title');
                    expect(element.hasAttribute('title')).toBe(false);
                });

                it('should remove a string attribute and update the property', () => {
                    element.removeAttribute('title');
                    expect(element.title).toBeNull();
                });

                it('should remove a numeric attribute and update the property', () => {
                    element.removeAttribute('age');
                    expect(element.age).toBeNull();
                });
            });
        });

        describe('globalStyles', () => {
            it.skipIf(typeof CSSStyleSheet === 'undefined' || !CSSStyleSheet.prototype.replaceSync)(
                'should apply global CSSStyleSheet on define',
                () => {
                    const sheet = new CSSStyleSheet();
                    sheet.replaceSync('test-component-82 { color: red; }');

                    @DNA.customElement('test-component-82')
                    class TestElement extends DNA.Component {
                        static globalStyles = sheet;
                    }

                    const element = new TestElement();
                    wrapper.appendChild(element);

                    const styles = getComputedStyle(element);
                    expect(styles.color).toBeOneOf(['red', 'rgb(255, 0, 0)']);
                }
            );

            it('should apply global CSS string on define', () => {
                @DNA.customElement('test-component-83')
                class TestElement extends DNA.Component {
                    static globalStyles = 'test-component-83 { color: red; }';
                }

                const element = new TestElement();
                wrapper.appendChild(element);

                const styles = getComputedStyle(element);
                expect(styles.color).toBeOneOf(['red', 'rgb(255, 0, 0)']);
            });

            it('should apply multiple global styles on define', () => {
                @DNA.customElement('test-component-84')
                class TestElement extends DNA.Component {
                    static globalStyles = [
                        'test-component-84 { color: red; }',
                        'test-component-84 { display: block; }',
                    ];
                }

                const element = new TestElement();
                wrapper.appendChild(element);

                const styles = getComputedStyle(element);
                expect(styles.color).toBeOneOf(['red', 'rgb(255, 0, 0)']);
                expect(styles.display).toBe('block');
            });

            it.skipIf(typeof CSSStyleSheet === 'undefined' || !CSSStyleSheet.prototype.replaceSync)(
                'should apply global CSSStyleSheet only once',
                () => {
                    const sheet = new CSSStyleSheet();
                    sheet.replaceSync('test-component-85, test-component-86 { color: red; }');

                    @DNA.customElement('test-component-85')
                    class _TestElement extends DNA.Component {
                        static globalStyles = sheet;
                    }

                    @DNA.customElement('test-component-86')
                    class _TestElement2 extends DNA.Component {
                        static globalStyles = sheet;
                    }

                    expect(document.head.querySelectorAll('style')).toHaveLength(1);
                }
            );

            it('should expose the style elements of the global styles', () => {
                const shared = 'test-component-global-styles-1, test-component-global-styles-2 { display: block; }';

                @DNA.customElement('test-component-global-styles-1')
                class TestElement extends DNA.Component {
                    static globalStyles = [shared, 'test-component-global-styles-1 { color: red; }'];
                }

                @DNA.customElement('test-component-global-styles-2')
                class TestElement2 extends DNA.Component {
                    static globalStyles = shared;
                }

                const styles = TestElement.adoptedStyles;
                expect(styles.map((style) => style.textContent)).toEqual([
                    shared,
                    'test-component-global-styles-1 { color: red; }',
                ]);
                for (const style of styles) {
                    expect(style.parentNode).toBe(document.head);
                }
                expect(TestElement2.adoptedStyles).toEqual([styles[0]]);
            });

            it('should expose a readonly list', () => {
                @DNA.customElement('test-component-global-styles-3')
                class TestElement extends DNA.Component {
                    static globalStyles = 'test-component-global-styles-3 { color: red; }';
                }

                const styles = TestElement.adoptedStyles;
                expect(Object.isFrozen(styles)).toBe(true);
                expect(() => {
                    (TestElement as { adoptedStyles: readonly HTMLStyleElement[] }).adoptedStyles = [];
                }).toThrow(TypeError);
                expect(TestElement.adoptedStyles).toBe(styles);
            });

            it('should keep the style elements of each definition', () => {
                @DNA.customElement('test-component-global-styles-4')
                class TestElement extends DNA.Component {
                    static globalStyles = 'test-component-global-styles-4 { color: red; }';
                }

                @DNA.customElement('test-component-global-styles-5')
                class TestElement2 extends TestElement {
                    static globalStyles = 'test-component-global-styles-5 { color: blue; }';
                }

                expect(TestElement.adoptedStyles.map((style) => style.textContent)).toEqual([
                    'test-component-global-styles-4 { color: red; }',
                ]);
                expect(TestElement2.adoptedStyles.map((style) => style.textContent)).toEqual([
                    'test-component-global-styles-5 { color: blue; }',
                ]);
            });

            it('should expose no style elements for components without global styles', () => {
                @DNA.customElement('test-component-global-styles-6')
                class TestElement extends DNA.Component {}

                expect(TestElement.adoptedStyles).toEqual([]);
                expect(DNA.Component.adoptedStyles).toEqual([]);
            });

            describe('nonce', () => {
                /**
                 * Load DNA in a page that allows only the inline styles with a nonce.
                 * @param head The HTML of the head of the page.
                 * @param setup The code to run before the component is defined.
                 * @returns The computed styles of the component and of its scoped styles, and the blocked directives.
                 */
                const loadPage = async (head: string, setup = '') => {
                    const frame = document.createElement('iframe');
                    frame.srcdoc = `
                        <meta http-equiv="Content-Security-Policy" content="style-src 'nonce-test'">
                        ${head}
                        <script>
                            // count the coverage of the frame with the one of the page
                            window.__VITEST_COVERAGE__ = window.parent.__VITEST_COVERAGE__;
                            window.violations = [];
                            document.addEventListener('securitypolicyviolation', (event) => {
                                window.violations.push(event.effectiveDirective);
                            });
                        </script>
                        <script type="module">
                            import { Component, define, getNonce, h, setNonce } from '${new URL('../src/index.ts', import.meta.url).href}';

                            ${setup}
                            define('test-nonce', class extends Component {
                                static globalStyles = 'test-nonce { color: red; }';

                                render() {
                                    return [
                                        h('style', { nonce: getNonce() }, 'p { color: blue; }'),
                                        h('p', { style: 'display: flex' }, 'Text'),
                                    ];
                                }
                            });
                            window.loaded = true;
                        </script>
                        <test-nonce></test-nonce>
                    `;
                    document.body.appendChild(frame);
                    onTestFinished(() => frame.remove());

                    const frameWindow = frame.contentWindow as Window & { loaded?: boolean; violations: string[] };
                    await vi.waitFor(() => expect(frameWindow.loaded).toBe(true), 5000);
                    // the violations are dispatched in a task
                    await new Promise((resolve) => setTimeout(resolve, 50));

                    const styleOf = (selector: string) =>
                        frameWindow.getComputedStyle(frameWindow.document.querySelector(selector) as Element);
                    return {
                        host: styleOf('test-nonce').color,
                        scoped: styleOf('test-nonce p').color,
                        inline: styleOf('test-nonce p').display,
                        violations: frameWindow.violations,
                    };
                };

                const styled = {
                    host: 'rgb(255, 0, 0)',
                    scoped: 'rgb(0, 0, 255)',
                    inline: 'flex',
                    violations: [],
                };

                it('should use the nonce of the meta tag', async () => {
                    expect(await loadPage('<meta property="csp-nonce" nonce="test">')).toEqual(styled);
                    expect(await loadPage('<meta name="csp-nonce" content="test">')).toEqual(styled);
                });

                it('should use the configured nonce before the one of the meta tag', async () => {
                    expect(await loadPage('<meta property="csp-nonce" nonce="other">', "setNonce('test');")).toEqual(
                        styled
                    );
                });

                it('should not set the nonce when the page does not have one', () => {
                    @DNA.customElement('test-component-global-styles-7')
                    class TestElement extends DNA.Component {
                        static globalStyles = 'test-component-global-styles-7 { color: red; }';
                    }

                    expect(DNA.getNonce()).toBeUndefined();
                    expect(TestElement.adoptedStyles[0].hasAttribute('nonce')).toBe(false);
                });
            });
        });
    },
    10 * 1000
);
