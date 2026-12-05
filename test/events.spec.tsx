import _decorate from '@babel/runtime/helpers/decorate';
import * as DNA from '@chialab/dna';
import { __decorate } from 'tslib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe(
    'events',
    () => {
        let wrapper: HTMLElement;
        beforeEach(() => {
            wrapper = document.createElement('div');
            wrapper.ownerDocument.body.appendChild(wrapper);
        });

        afterEach(() => {
            if (wrapper.parentNode) {
                wrapper.ownerDocument.body.removeChild(wrapper);
            }
        });

        describe('dispatchEvent', () => {
            it('should dispatch custom events', () => {
                const listener = vi.fn();
                wrapper.addEventListener('click', listener);
                DNA.dispatchEvent(wrapper, 'click');
                expect(listener).toHaveBeenCalled();
            });

            it('should dispatch custom events with details', () => {
                const listener = vi.fn();
                const details = {};
                wrapper.addEventListener('click', (event) => listener(event.detail));
                DNA.dispatchEvent(wrapper, 'click', details);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(details);
            });

            it('should dispatch custom events that does bubble', () => {
                const listener = vi.fn();
                const details = {};
                const child = document.createElement('button');
                wrapper.appendChild(child);
                wrapper.addEventListener('click', (event) => listener(event.bubbles));
                DNA.dispatchEvent(child, 'click', details, true);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(true);
            });

            it('should dispatch custom events that is canceleable', () => {
                const listener = vi.fn();

                const details = {};
                const child = document.createElement('button');
                wrapper.appendChild(child);
                wrapper.addEventListener('click', (event) => listener(event.cancelable));
                DNA.dispatchEvent(child, 'click', details, true, true);
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(true);
            });

            it('should dispatch custom events that does not bubble', () => {
                const listener1 = vi.fn();
                const listener2 = vi.fn();

                const button = document.createElement('button');
                wrapper.appendChild(button);

                wrapper.addEventListener('click', (event) => listener1(event.bubbles));
                button.addEventListener('click', (event) => listener2(event.bubbles));
                DNA.dispatchEvent(button, 'click', null, false);

                expect(listener1).not.toHaveBeenCalled();
                expect(listener2).toHaveBeenCalled();
                expect(listener2).toHaveBeenCalledWith(false);
            });

            it('should dispatch custom events that is not canceleable', () => {
                const listener = vi.fn();

                const details = {};
                const child = document.createElement('button');
                wrapper.appendChild(child);
                wrapper.addEventListener('click', (event) => listener(event.cancelable));
                DNA.dispatchEvent(child, 'click', details, true, false);

                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledWith(false);
            });

            it('should validate dispatch input', () => {
                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.dispatchEvent(null);
                }).toThrow(new TypeError('The provided element must be a Node'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.dispatchEvent(wrapper, null);
                }).toThrow(new TypeError('The provided object must be an Event'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.dispatchEvent(wrapper, 'click', null, null, null, null);
                }).toThrow(TypeError);

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.dispatchEvent(wrapper, 'click', null, true, null, null);
                }).toThrow(TypeError);

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.dispatchEvent(wrapper, 'click', null, true, true, null);
                }).toThrow(TypeError);
            });
        });

        describe('dispatchAyncEvent', () => {
            it('should trigger an event and return a Promise', async () => {
                wrapper.addEventListener('custom', (event) => {
                    (event as DNA.AsyncEvent).respondWith(async () => event.type);
                });
                wrapper.addEventListener('custom', (event) => {
                    (event as DNA.AsyncEvent).respondWith(async () => (event.target as HTMLElement).tagName);
                });
                const response = await DNA.dispatchAsyncEvent(wrapper, 'custom');
                expect(response).toStrictEqual(['custom', 'DIV']);
            });
        });

        describe('delegateEventListener', () => {
            it('should delegate a listener', () => {
                const listener = vi.fn((event) => {
                    event.preventDefault();
                });

                const button = document.createElement('button');
                wrapper.appendChild(button);
                DNA.delegateEventListener(wrapper, 'click', 'button', listener);
                DNA.delegateEventListener(wrapper, 'mouseenter', 'button', listener);
                button.click();
                DNA.dispatchEvent(button, 'mouseenter');

                expect(listener).toHaveBeenCalledTimes(2);
            });

            it('should validate delegation input', () => {
                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.delegateEventListener(false, false, false, false);
                }).toThrow(new TypeError('The provided element must be a Node'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.delegateEventListener(wrapper, false, false, false);
                }).toThrow(new TypeError('The provided event name must be a string'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.delegateEventListener(wrapper, 'click', false, false);
                }).toThrow(new TypeError('The provided selector must be a string or null'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.delegateEventListener(wrapper, 'click', 'button', false);
                }).toThrow(new TypeError('The provided callback must be a function'));
            });

            it('should stop propagation', () => {
                const listener1 = vi.fn((event) => {
                    event.preventDefault();
                });
                const listener2 = vi.fn((event) => {
                    event.stopPropagation();
                    event.preventDefault();
                });
                const listener3 = vi.fn((event) => {
                    event.preventDefault();
                });
                const listener4 = vi.fn((event) => {
                    event.preventDefault();
                });

                const child = document.createElement('div');
                const button = document.createElement('button');
                wrapper.appendChild(child);
                child.appendChild(button);
                DNA.delegateEventListener(child, 'click', 'div', listener1);
                DNA.delegateEventListener(child, 'click', 'button', listener2);
                DNA.delegateEventListener(child, 'click', 'button', listener3);
                DNA.delegateEventListener(child, 'click', null, listener4);
                button.click();

                expect(listener1).not.toHaveBeenCalled();
                expect(listener2).toHaveBeenCalled();
                expect(listener3).toHaveBeenCalled();
                expect(listener4).not.toHaveBeenCalled();
            });

            it('should immediately stop propagation', () => {
                const listener1 = vi.fn((event) => {
                    event.preventDefault();
                });
                const listener2 = vi.fn((event) => {
                    event.stopImmediatePropagation();
                    event.preventDefault();
                });
                const listener3 = vi.fn((event) => {
                    event.preventDefault();
                });
                const listener4 = vi.fn((event) => {
                    event.preventDefault();
                });

                const child = document.createElement('div');
                const button = document.createElement('button');
                wrapper.appendChild(child);
                child.appendChild(button);
                DNA.delegateEventListener(child, 'click', 'div', listener1);
                DNA.delegateEventListener(child, 'click', 'button', listener2);
                DNA.delegateEventListener(child, 'click', 'button', listener3);
                DNA.delegateEventListener(child, 'click', null, listener4);
                button.click();

                expect(listener1).not.toHaveBeenCalled();
                expect(listener2).toHaveBeenCalled();
                expect(listener3).not.toHaveBeenCalled();
                expect(listener4).not.toHaveBeenCalled();
            });
        });

        describe('undelegateEventListener', () => {
            it('should remove a delegated event listener', () => {
                const listener = vi.fn((event) => {
                    event.preventDefault();
                });
                const listener2 = vi.fn((event) => {
                    event.preventDefault();
                });

                const button = document.createElement('button');
                wrapper.appendChild(button);
                DNA.delegateEventListener(wrapper, 'click', 'button', listener);
                DNA.delegateEventListener(wrapper, 'click', 'button', listener2);
                button.click();
                DNA.undelegateEventListener(wrapper, 'click', 'button', listener2);
                button.click();

                expect(listener).toHaveBeenCalledTimes(2);
                expect(listener2).toHaveBeenCalledOnce();
            });

            it('should delegate an event again after removing all of its listeners', () => {
                const listener = vi.fn();
                const listener2 = vi.fn();

                const button = document.createElement('button');
                wrapper.appendChild(button);
                DNA.delegateEventListener(wrapper, 'click', 'button', listener);
                DNA.undelegateEventListener(wrapper, 'click', 'button', listener);
                DNA.delegateEventListener(wrapper, 'click', 'button', listener2);
                button.click();

                expect(listener).not.toHaveBeenCalled();
                expect(listener2).toHaveBeenCalledOnce();
            });

            it('should do nothing if there are no delegations', () => {
                const button = document.createElement('button');
                expect(() => {
                    DNA.undelegateEventListener(button, 'click', null, (event) => {
                        event.preventDefault();
                    });
                }).not.toThrow();
            });

            it('should do nothing if there are no delegations for an event', () => {
                const button = document.createElement('button');
                DNA.delegateEventListener(button, 'click', null, (event) => {
                    event.preventDefault();
                });
                expect(() => {
                    DNA.undelegateEventListener(button, 'missing', null, () => undefined);
                }).not.toThrow();
            });

            it('should validate undelegateEventListener input', () => {
                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.undelegateEventListener(false, false, false, false);
                }).toThrow(new TypeError('The provided element must be a Node'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.undelegateEventListener(wrapper, false, false, false);
                }).toThrow(new TypeError('The provided event name must be a string'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.undelegateEventListener(wrapper, 'click', false, false);
                }).toThrow(new TypeError('The provided selector must be a string or null'));

                expect(() => {
                    // @ts-expect-error We are checking the type validation
                    DNA.undelegateEventListener(wrapper, 'click', 'button', false);
                }).toThrow(new TypeError('The provided callback must be a function'));
            });

            it('should delegate listeners to slotted contents', () => {
                const callback = vi.fn();
                const TestElement = DNA.define(
                    'test-events-1',
                    class extends DNA.Component {
                        static get listeners() {
                            return {
                                'click .button_wrapper': this.prototype.method,
                            };
                        }

                        render() {
                            return DNA.html`<div class="button_wrapper"><slot /></div>`;
                        }

                        method(event: Event, target?: Node) {
                            event.preventDefault();
                            callback(event.type, (target as HTMLElement).tagName);
                        }
                    }
                );

                const element = new TestElement();
                wrapper.appendChild(element);

                const button = document.createElement('button');
                element.appendChild(button);

                expect(callback).not.toHaveBeenCalled();
                button.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'DIV');
            });
        });

        describe('getListeners', () => {
            it('should return the listeners of a component', () => {
                const click = () => undefined;
                const change = () => undefined;
                const TestElement = DNA.define(
                    'test-events-get-listeners-1',
                    class extends DNA.Component {
                        static get listeners() {
                            return {
                                click,
                                'change input': { callback: change, passive: true },
                            };
                        }
                    }
                );

                expect(DNA.getListeners(TestElement.prototype)).toEqual([
                    ['click', null, click, {}],
                    ['change', 'input', change, { passive: true }],
                ]);
            });

            it('should set up new instances with the returned listeners', () => {
                const callback = vi.fn();
                const removed = vi.fn();
                const TestElement = DNA.define(
                    'test-events-get-listeners-2',
                    class extends DNA.Component {
                        static get listeners() {
                            return {
                                click: callback,
                                focus: removed,
                            };
                        }
                    }
                );

                const listeners = DNA.getListeners(TestElement.prototype);
                listeners.splice(
                    listeners.findIndex(([eventName]) => eventName === 'focus'),
                    1
                );
                const element = new TestElement();
                wrapper.appendChild(element);
                element.dispatchEvent('click');
                element.dispatchEvent('focus');

                expect(callback).toHaveBeenCalledOnce();
                expect(removed).not.toHaveBeenCalled();
            });
        });

        describe('listeners getter', () => {
            it('should add a listener', () => {
                const callback = vi.fn();
                const TestElement = DNA.define(
                    'test-events-2',
                    class extends DNA.Component {
                        static get listeners() {
                            return {
                                click: this.prototype.method,
                                change: (event: Event, target?: Node) => {
                                    callback(event.type, (target as HTMLElement).tagName);
                                },
                            };
                        }

                        method(event: Event, target?: Node) {
                            event.preventDefault();
                            callback(event.type, (target as HTMLElement).tagName);
                        }
                    }
                );
                const element = new TestElement();
                wrapper.appendChild(element);

                expect(callback).not.toHaveBeenCalled();
                element.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'TEST-EVENTS-2');
                element.dispatchEvent('change', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback).toHaveBeenCalledWith('change', 'TEST-EVENTS-2');
                expect(callback).toHaveBeenCalledTimes(2);
            });

            it('should add a delegated listener', () => {
                const callback = vi.fn();
                const TestElement = DNA.define(
                    'test-events-3',
                    class extends DNA.Component {
                        static get listeners() {
                            return {
                                'click button': (event: Event, target?: Node) => {
                                    event.preventDefault();
                                    callback(event.type, (target as HTMLElement).tagName);
                                },
                            };
                        }

                        render() {
                            return <button type="button">Click me</button>;
                        }
                    }
                );

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(callback).not.toHaveBeenCalled();
                element.querySelector('button')?.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'BUTTON');
            });

            it('should inherit listeners', () => {
                const callback1 = vi.fn((event: Event) => {
                    event.preventDefault();
                });
                const callback2 = vi.fn();
                const callback3 = vi.fn((event: Event) => {
                    event.preventDefault();
                });
                const callback4 = vi.fn();
                const BaseElement = DNA.define(
                    'test-events-4',
                    class extends DNA.Component {
                        static get listeners(): Record<string, DNA.ListenerConfig> {
                            return {
                                'click button': callback1,
                                change: callback2,
                            };
                        }

                        render() {
                            return <button type="button">Click me</button>;
                        }
                    }
                );
                const TestElement1 = DNA.define(
                    'test-events-5',
                    class extends BaseElement {
                        static get listeners() {
                            return {
                                'click button': callback3,
                                drop: callback4,
                            };
                        }
                    }
                );
                const TestElement2 = DNA.define(
                    'test-events-6',
                    class extends BaseElement {
                        static get listeners() {
                            return {};
                        }
                    }
                );

                const element1 = new TestElement1();
                wrapper.appendChild(element1);
                expect(callback1).not.toHaveBeenCalled();
                expect(callback2).not.toHaveBeenCalled();
                expect(callback3).not.toHaveBeenCalled();
                element1.querySelector('button')?.click();
                element1.dispatchEvent('change', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalled();
                expect(callback2).toHaveBeenCalled();
                expect(callback3).toHaveBeenCalled();

                const element2 = new TestElement2();
                wrapper.appendChild(element2);
                element2.querySelector('button')?.click();
                element2.dispatchEvent('drop', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalledTimes(2);
                expect(callback2).toHaveBeenCalledOnce();
                expect(callback3).toHaveBeenCalledOnce();
                expect(callback4).not.toHaveBeenCalled();
            });
        });

        describe('listener decorator', () => {
            it('should add a listener', () => {
                const callback = vi.fn();

                @DNA.customElement('test-events-7')
                class TestElement extends DNA.Component {
                    @DNA.listen('click')
                    method(event: Event, target?: Node) {
                        event.preventDefault();
                        callback(event.type, (target as HTMLElement).tagName);
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(callback).not.toHaveBeenCalled();
                element.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'TEST-EVENTS-7');
            });

            it('should add a delegated listener', () => {
                const callback = vi.fn();

                @DNA.customElement('test-events-8')
                class TestElement extends DNA.Component {
                    render() {
                        return <button type="button">Click me</button>;
                    }

                    @DNA.listen('click', 'button')
                    method(event: Event, target?: Node) {
                        event.preventDefault();
                        callback(event.type, (target as HTMLElement).tagName);
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(callback).not.toHaveBeenCalled();
                element.querySelector('button')?.click();
                expect(callback).toHaveBeenCalledWith('click', 'BUTTON');
                expect(callback).toHaveBeenCalled();
            });

            it('should inherit listeners', () => {
                const callback1 = vi.fn();
                const callback2 = vi.fn();
                const callback3 = vi.fn();
                const callback4 = vi.fn();

                @DNA.customElement('test-events-9')
                class BaseElement extends DNA.Component {
                    render() {
                        return <button type="button">Click me</button>;
                    }

                    @DNA.listen('click', 'button')
                    callback1(event: Event, target?: Node) {
                        event.preventDefault();
                        callback1(event, target);
                    }

                    @DNA.listen('change')
                    callback2(event: Event, target?: Node) {
                        event.preventDefault();
                        callback2(event, target);
                    }
                }

                @DNA.customElement('test-events-10')
                class TestElement1 extends BaseElement {
                    @DNA.listen('click', 'button')
                    callback3(event: Event, target?: Node) {
                        event.preventDefault();
                        callback3(event, target);
                    }

                    @DNA.listen('drop')
                    callback4(event: Event, target?: Node) {
                        event.preventDefault();
                        callback4(event, target);
                    }
                }

                @DNA.customElement('test-events-11')
                class TestElement2 extends BaseElement {}

                const element1 = new TestElement1();
                wrapper.appendChild(element1);
                expect(callback1).not.toHaveBeenCalled();
                expect(callback2).not.toHaveBeenCalled();
                expect(callback3).not.toHaveBeenCalled();
                element1.querySelector('button')?.click();
                element1.dispatchEvent('change', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalled();
                expect(callback2).toHaveBeenCalled();
                expect(callback3).toHaveBeenCalled();

                const element2 = new TestElement2();
                wrapper.appendChild(element2);
                element2.querySelector('button')?.click();
                element2.dispatchEvent('drop', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalledTimes(2);
                expect(callback2).toHaveBeenCalledOnce();
                expect(callback3).toHaveBeenCalledOnce();
                expect(callback4).not.toHaveBeenCalled();
            });
        });

        describe('listener decorator (typescript)', () => {
            it('should add a listener', () => {
                const callback = vi.fn();

                let TestElement = class TestElement extends DNA.Component {
                    method(event: Event, target: HTMLElement) {
                        event.preventDefault();
                        callback(event.type, target.tagName);
                    }
                };
                __decorate([DNA.listen('click')], TestElement.prototype, 'method', undefined);
                TestElement = __decorate([DNA.customElement('test-events-25')], TestElement);

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(callback).not.toHaveBeenCalled();
                element.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'TEST-EVENTS-25');
            });

            it('should add a delegated listener', () => {
                const callback = vi.fn();

                let TestElement = class TestElement extends DNA.Component {
                    method(event: Event, target: HTMLElement) {
                        event.preventDefault();
                        callback(event.type, target.tagName);
                    }

                    render() {
                        return <button type="button">Click me</button>;
                    }
                };

                __decorate([DNA.listen('click', 'button')], TestElement.prototype, 'method', undefined);
                TestElement = __decorate([DNA.customElement('test-events-26')], TestElement);

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(callback).not.toHaveBeenCalled();
                element.querySelector('button')?.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'BUTTON');
            });

            it('should inherit listeners', () => {
                const callback1 = vi.fn((event) => {
                    event.preventDefault();
                });
                const callback2 = vi.fn();
                const callback3 = vi.fn((event) => {
                    event.preventDefault();
                });
                const callback4 = vi.fn();

                let BaseElement = class BaseElement extends DNA.Component {
                    callback1(event: Event) {
                        event.preventDefault();
                        callback1(event);
                    }

                    callback2(event: Event) {
                        event.preventDefault();
                        callback2(event);
                    }

                    render() {
                        return <button type="button">Click me</button>;
                    }
                };

                let TestElement1 = class TestElement1 extends BaseElement {
                    callback3(event: Event) {
                        event.preventDefault();
                        callback3(event);
                    }

                    callback4(event: Event) {
                        event.preventDefault();
                        callback4(event);
                    }
                };

                let TestElement2 = class TestElement2 extends BaseElement {};

                __decorate([DNA.listen('click', 'button')], BaseElement.prototype, 'callback1', undefined);
                __decorate([DNA.listen('change')], BaseElement.prototype, 'callback2', undefined);
                BaseElement = __decorate([DNA.customElement('test-events-27')], BaseElement);

                __decorate([DNA.listen('click', 'button')], TestElement1.prototype, 'callback3', undefined);
                __decorate([DNA.listen('drop')], TestElement1.prototype, 'callback4', undefined);
                TestElement1 = __decorate([DNA.customElement('test-events-28')], TestElement1);

                TestElement2 = __decorate([DNA.customElement('test-events-29')], TestElement2);

                const element1 = new TestElement1();
                wrapper.appendChild(element1);
                expect(callback1).not.toHaveBeenCalled();
                expect(callback2).not.toHaveBeenCalled();
                expect(callback3).not.toHaveBeenCalled();
                element1.querySelector('button')?.click();
                element1.dispatchEvent('change', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalled();
                expect(callback2).toHaveBeenCalled();
                expect(callback3).toHaveBeenCalled();

                const element2 = new TestElement2();
                wrapper.appendChild(element2);
                element2.querySelector('button')?.click();
                element2.dispatchEvent('drop', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalledTimes(2);
                expect(callback2).toHaveBeenCalledOnce();
                expect(callback3).toHaveBeenCalledOnce();
                expect(callback4).not.toHaveBeenCalled();
            });
        });

        describe('listener decorator (babel)', () => {
            it('should add a listener', () => {
                const callback = vi.fn();

                const TestElement = _decorate(
                    [DNA.customElement('test-events-12')],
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
                                    kind: 'method',
                                    decorators: [DNA.listen('click')],
                                    key: 'method',
                                    value(event: Event, target?: Node) {
                                        event.preventDefault();
                                        callback(event.type, (target as HTMLElement).tagName);
                                    },
                                },
                            ],
                        };
                    },
                    DNA.Component
                );

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(callback).not.toHaveBeenCalled();
                element.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'TEST-EVENTS-12');
            });

            it('should add a delegated listener', () => {
                const callback = vi.fn();

                const TestElement = _decorate(
                    [DNA.customElement('test-events-13')],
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
                                    kind: 'method',
                                    decorators: [DNA.listen('click', 'button')],
                                    key: 'method',
                                    value(event: Event, target?: Node) {
                                        event.preventDefault();
                                        callback(event.type, (target as HTMLElement).tagName);
                                    },
                                },
                                {
                                    kind: 'method',
                                    key: 'render',
                                    value() {
                                        return <button type="button">Click me</button>;
                                    },
                                },
                            ],
                        };
                    },
                    DNA.Component
                );

                const element = new TestElement();
                wrapper.appendChild(element);
                expect(callback).not.toHaveBeenCalled();
                element.querySelector('button')?.click();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveBeenCalledWith('click', 'BUTTON');
            });

            it('should inherit listeners', () => {
                const callback1 = vi.fn((event) => {
                    event.preventDefault();
                });
                const callback2 = vi.fn();
                const callback3 = vi.fn((event) => {
                    event.preventDefault();
                });
                const callback4 = vi.fn();

                const BaseElement = _decorate(
                    [DNA.customElement('test-events-14')],
                    (_initialize, _DNA$Component) => {
                        class BaseElement extends _DNA$Component {
                            constructor(node?: HTMLElement) {
                                super(node);

                                _initialize(this);
                            }
                        }

                        return {
                            F: BaseElement,
                            d: [
                                {
                                    kind: 'method',
                                    decorators: [DNA.listen('click', 'button')],
                                    key: 'callback1',
                                    value: callback1,
                                },
                                {
                                    kind: 'method',
                                    decorators: [DNA.listen('change')],
                                    key: 'callback2',
                                    value: callback2,
                                },
                                {
                                    kind: 'method',
                                    key: 'render',
                                    value() {
                                        return <button type="button">Click me</button>;
                                    },
                                },
                            ],
                        };
                    },
                    DNA.Component
                );

                const TestElement1 = _decorate(
                    [DNA.customElement('test-events-15')],
                    (_initialize, _BaseElement) => {
                        class TestElement1 extends _BaseElement {
                            constructor(node?: HTMLElement) {
                                super(node);

                                _initialize(this);
                            }
                        }

                        return {
                            F: TestElement1,
                            d: [
                                {
                                    kind: 'method',
                                    decorators: [DNA.listen('click', 'button')],
                                    key: 'callback3',
                                    value: callback3,
                                },
                                {
                                    kind: 'method',
                                    decorators: [DNA.listen('drop')],
                                    key: 'callback4',
                                    value: callback4,
                                },
                            ],
                        };
                    },
                    BaseElement
                );

                const TestElement2 = _decorate(
                    [DNA.customElement('test-events-16')],
                    (_initialize, _BaseElement) => {
                        class TestElement2 extends _BaseElement {
                            constructor(node?: HTMLElement) {
                                super(node);

                                _initialize(this);
                            }
                        }

                        return {
                            F: TestElement2,
                            d: [],
                        };
                    },
                    BaseElement
                );

                const element1 = new TestElement1();
                wrapper.appendChild(element1);
                expect(callback1).not.toHaveBeenCalled();
                expect(callback2).not.toHaveBeenCalled();
                expect(callback3).not.toHaveBeenCalled();
                element1.querySelector('button')?.click();
                element1.dispatchEvent('change', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalled();
                expect(callback2).toHaveBeenCalled();
                expect(callback3).toHaveBeenCalled();

                const element2 = new TestElement2();
                wrapper.appendChild(element2);
                element2.querySelector('button')?.click();
                element2.dispatchEvent('drop', {
                    bubbles: true,
                    cancelable: true,
                    composed: false,
                });
                expect(callback1).toHaveBeenCalledTimes(2);
                expect(callback2).toHaveBeenCalledOnce();
                expect(callback3).toHaveBeenCalledOnce();
                expect(callback4).not.toHaveBeenCalled();
            });
        });

        describe('fires decorator', () => {
            it('should add and remove an event listener', () => {
                const callback = vi.fn((event) => event.detail);

                @DNA.customElement('test-events-22')
                class TestElement extends DNA.Component {
                    @DNA.fires('custom')
                    oncustom: DNA.EventHandler;

                    method() {
                        this.dispatchEvent('custom', 'test');
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);

                element.oncustom = callback;
                expect(element.oncustom).toBeTypeOf('function');
                expect(element.oncustom).toBe(callback);
                expect(callback).not.toHaveBeenCalled();
                element.method();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveReturnedWith('test');
                element.oncustom = null;
                expect(element.oncustom).toBeNull();
                element.method();
                expect(callback).toHaveBeenCalledOnce();
            });

            it('should add a listener inferring event name', () => {
                const callback = vi.fn((event) => event.detail);

                @DNA.customElement('test-events-23')
                class TestElement extends DNA.Component {
                    @DNA.fires()
                    oncustom: DNA.EventHandler;

                    method() {
                        this.dispatchEvent('custom', 'test');
                    }
                }

                const element = new TestElement();
                wrapper.appendChild(element);

                element.oncustom = callback;
                expect(element.oncustom).toBeTypeOf('function');
                expect(element.oncustom).toBe(callback);
                expect(callback).not.toHaveBeenCalled();
                element.method();
                expect(callback).toHaveBeenCalled();
                expect(callback).toHaveReturnedWith('test');
            });

            it('should define a configurable property, like the other properties', () => {
                @DNA.customElement('test-events-fires-configurable')
                class TestElement extends DNA.Component {
                    @DNA.fires()
                    oncustom: DNA.EventHandler;

                    @DNA.property()
                    value?: string;
                }

                const prototype = TestElement.prototype;
                expect(Object.getOwnPropertyDescriptor(prototype, 'oncustom')?.configurable).toBe(true);
                expect(Object.getOwnPropertyDescriptor(prototype, 'value')?.configurable).toBe(true);
            });

            it('should throw when inferring event name with malformed property key', () => {
                expect(() => {
                    @DNA.customElement('test-events-24')
                    class _TestElement extends DNA.Component {
                        @DNA.fires()
                        xoncustom: DNA.EventHandler;

                        method() {
                            this.dispatchEvent('custom', 'test');
                        }
                    }
                }).toThrow(TypeError);
            });
        });

        describe('#dispatchEvent', () => {
            it('should dispatch an event', () => {
                const callback = vi.fn((event) => {
                    event.preventDefault();
                });
                const TestElement = DNA.define('test-events-17', class extends DNA.Component {});
                const element = new TestElement();
                wrapper.appendChild(element);
                wrapper.addEventListener('click', callback);

                expect(callback).not.toHaveBeenCalled();
                element.click();
                expect(callback).toHaveBeenCalled();
                wrapper.removeEventListener('click', callback);
            });

            it('should create and dispatch a custom event', () => {
                const callback = vi.fn((event) => {
                    event.preventDefault();
                });
                const TestElement = DNA.define('test-events-18', class extends DNA.Component {});
                const element = new TestElement();
                wrapper.appendChild(element);
                wrapper.addEventListener('click', callback);

                expect(callback).not.toHaveBeenCalled();
                element.dispatchEvent('click');
                expect(callback).toHaveBeenCalled();
                wrapper.removeEventListener('click', callback);
            });
        });

        describe('#dispatchAyncEvent', () => {
            it('should trigger an event and return a Promise', async () => {
                const TestElement = DNA.define(
                    'test-events-19',
                    class extends DNA.Component {
                        static get listeners() {
                            return {
                                click: this.prototype.method,
                            };
                        }

                        method(event: Event, target?: Node) {
                            event.preventDefault();
                            (event as DNA.AsyncEvent).respondWith(async () => event.type);
                            (event as DNA.AsyncEvent).respondWith(async () => (event.target as HTMLElement).tagName);
                        }
                    }
                );
                const element = new TestElement();
                const response = await element.dispatchAsyncEvent('click');

                expect(response).toStrictEqual(['click', 'TEST-EVENTS-19']);
            });
        });

        describe('#delegateEventListener', () => {
            it('should delegate an event', () => {
                const callback = vi.fn((event) => {
                    event.preventDefault();
                });
                const TestElement = DNA.define(
                    'test-events-20',
                    class extends DNA.Component {
                        render() {
                            return DNA.html`<button title="click me"></button>`;
                        }
                    }
                );
                const element = new TestElement();

                wrapper.appendChild(element);
                element.delegateEventListener('click', 'button', callback);
                expect(callback).not.toHaveBeenCalled();
                element.querySelector('button')?.click();
                expect(callback).toHaveBeenCalled();
            });
        });

        describe('#undelegateEventListener', () => {
            it('should undelegate an event', () => {
                const callback = vi.fn((event) => {
                    event.preventDefault();
                });
                const TestElement = DNA.define(
                    'test-events-21',
                    class extends DNA.Component {
                        render() {
                            return DNA.html`<button title="click me"></button>`;
                        }
                    }
                );
                const element = new TestElement();
                wrapper.appendChild(element);
                element.delegateEventListener('click', 'button', callback);

                expect(callback).not.toHaveBeenCalled();
                element.querySelector('button')?.click();
                expect(callback).toHaveBeenCalled();
                element.undelegateEventListener('click', 'button', callback);
                element.querySelector('button')?.click();
                expect(callback).toHaveBeenCalledOnce();
            });
        });
    },
    10 * 1000
);
