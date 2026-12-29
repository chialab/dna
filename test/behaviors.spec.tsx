import _decorate from '@babel/runtime/helpers/decorate';
import * as DNA from '@chialab/dna';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Create a behavior that logs its calls.
 */
const createBehavior = (log: string[], name = 'behavior', hooks: Partial<DNA.Behavior> = {}) => ({
    connect: vi.fn(() => {
        log.push(`${name}:connect`);
        return hooks.connect?.();
    }),
    disconnect: vi.fn(() => {
        log.push(`${name}:disconnect`);
        return hooks.disconnect?.();
    }),
});

describe('Behaviors', () => {
    let wrapper: HTMLElement;
    let log: string[];
    beforeEach(() => {
        log = [];
        wrapper = document.createElement('div');
        document.body.appendChild(wrapper);
    });

    afterEach(() => {
        wrapper.remove();
    });

    describe('lifecycle', () => {
        it('should connect after the first render and disconnect before the rendering is reset', () => {
            const nodes: (Element | null)[] = [];

            @DNA.customElement('test-behaviors-1')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                test = createBehavior(log, 'test', {
                    connect: () => nodes.push(this.querySelector('button')),
                    disconnect: () => nodes.push(this.querySelector('button')),
                });

                render() {
                    return <button type="button">Test</button>;
                }
            }

            const element = new TestElement();
            expect(log).toEqual([]);

            wrapper.append(element);
            expect(log).toEqual(['test:connect']);

            element.remove();
            expect(log).toEqual(['test:connect', 'test:disconnect']);
            expect(nodes[0]).toBeInstanceOf(HTMLButtonElement);
            expect(nodes[1]).toBe(nodes[0]);

            wrapper.append(element);
            expect(log).toEqual(['test:connect', 'test:disconnect', 'test:connect']);
        });

        it('should connect again when the component is moved', () => {
            @DNA.customElement('test-behaviors-2')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                test = createBehavior(log, 'test');
            }

            const element = new TestElement();
            const child = document.createElement('div');
            wrapper.append(element, child);
            child.append(element);
            expect(log).toEqual(['test:connect', 'test:disconnect', 'test:connect']);
        });

        it('should connect the behaviors of the elements in the page', () => {
            wrapper.innerHTML = '<test-behaviors-3></test-behaviors-3>';

            @DNA.customElement('test-behaviors-3')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                test = createBehavior(log, 'test');
            }

            expect(wrapper.firstElementChild).toBeInstanceOf(TestElement);
            expect(log).toEqual(['test:connect']);
        });

        it('should work with customized built-in elements', async () => {
            @DNA.customElement('test-behaviors-4', { extends: 'button' })
            class TestElement extends DNA.HTML.Button {
                @DNA.behavior()
                test = createBehavior(log, 'test');
            }

            const element = new TestElement();
            wrapper.append(element);
            // polyfilled elements are connected and disconnected asynchronously
            await vi.waitFor(() => expect(log).toEqual(['test:connect']));
            element.remove();
            await vi.waitFor(() => expect(log).toEqual(['test:connect', 'test:disconnect']));
        });

        it('should connect once the hydration ends', () => {
            @DNA.customElement('test-behaviors-5')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                test = createBehavior(log, 'test');
            }

            const connected = new TestElement();
            const removed = new TestElement();
            DNA.isHydrating(true);
            try {
                wrapper.append(connected, removed);
                removed.remove();
                expect(log).toEqual([]);
            } finally {
                DNA.isHydrating(false);
            }
            expect(connected.test.connect).toHaveBeenCalledOnce();
            expect(removed.test.connect).not.toHaveBeenCalled();
        });

        it('should not connect if the render removes the component', () => {
            @DNA.customElement('test-behaviors-6')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                test = createBehavior(log, 'test');

                updatedCallback() {
                    super.updatedCallback();
                    this.remove();
                }
            }

            wrapper.append(new TestElement());
            expect(log).toEqual([]);
        });

        it('should reset the rendering and disconnect the others if a behavior throws', () => {
            @DNA.customElement('test-behaviors-7')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                first = createBehavior(log, 'first');

                @DNA.behavior()
                second = createBehavior(log, 'second', {
                    disconnect: () => {
                        throw new Error('Test error');
                    },
                });

                render() {
                    return <button type="button">Test</button>;
                }
            }

            const element = new TestElement();
            element.connectedCallback();
            expect(element.childNodes).toHaveLength(1);
            expect(() => element.disconnectedCallback()).toThrow('Test error');
            expect(log).toEqual(['first:connect', 'second:connect', 'second:disconnect', 'first:disconnect']);
            expect(element.childNodes).toHaveLength(0);
        });
    });

    describe('inheritance', () => {
        it('should connect the base class first and disconnect in reverse order', () => {
            class BaseElement extends DNA.Component {
                @DNA.behavior()
                first = createBehavior(log, 'first');

                @DNA.behavior()
                second = createBehavior(log, 'second');
            }

            @DNA.customElement('test-behaviors-10')
            class TestElement extends BaseElement {
                @DNA.behavior()
                third = createBehavior(log, 'third');
            }

            const element = new TestElement();
            wrapper.append(element);
            expect(log).toEqual(['first:connect', 'second:connect', 'third:connect']);

            log.splice(0);
            element.remove();
            expect(log).toEqual(['third:disconnect', 'second:disconnect', 'first:disconnect']);
        });

        it('should bind only the behavior of the derived class when it overrides a field', () => {
            @DNA.customElement('test-behaviors-11')
            class BaseElement extends DNA.Component {
                @DNA.property({ type: Boolean })
                disabled = false;

                @DNA.behavior()
                first = createBehavior(log, 'first');

                @DNA.behavior()
                second = createBehavior(log, 'second');
            }

            @DNA.customElement('test-behaviors-12')
            class TestElement extends BaseElement {
                @DNA.behavior({ when: (host: TestElement) => !host.disabled })
                first = createBehavior(log, 'override');
            }

            const element = new TestElement();
            wrapper.append(element);
            expect(log).toEqual(['override:connect', 'second:connect']);
            element.disabled = true;
            expect(log).toEqual(['override:connect', 'second:connect', 'override:disconnect']);

            log.splice(0);
            const base = new BaseElement();
            wrapper.append(base);
            base.disabled = true;
            expect(log).toEqual(['first:connect', 'second:connect']);
        });
    });

    describe('when', () => {
        it('should follow the condition while the component is connected', () => {
            const when = vi.fn((host: TestElement) => !host.disabled);

            @DNA.customElement('test-behaviors-20')
            class TestElement extends DNA.Component {
                @DNA.property({ type: Boolean })
                disabled = false;

                @DNA.behavior({ when })
                test = createBehavior(log, 'test');
            }

            const element = new TestElement();
            element.disabled = true;
            expect(when).not.toHaveBeenCalled();
            wrapper.append(element);
            expect(log).toEqual([]);

            element.disabled = false;
            expect(log).toEqual(['test:connect']);
            element.disabled = true;
            expect(log).toEqual(['test:connect', 'test:disconnect']);
            element.disabled = false;
            element.remove();
            expect(log).toEqual(['test:connect', 'test:disconnect', 'test:connect', 'test:disconnect']);

            when.mockClear();
            element.disabled = true;
            expect(when).not.toHaveBeenCalled();
        });

        it('should be evaluated after the observers and the render', () => {
            @DNA.customElement('test-behaviors-21')
            class TestElement extends DNA.Component {
                @DNA.state()
                open = false;

                @DNA.behavior({ when: (host: TestElement) => host.open })
                test = createBehavior(log, 'test', {
                    connect: () => log.push(`panel:${!!this.querySelector('[role="dialog"]')}`),
                });

                @DNA.observe('open')
                onOpen() {
                    log.push('observer');
                }

                render() {
                    return this.open ? <div role="dialog" /> : null;
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            element.open = true;
            expect(log).toEqual(['observer', 'test:connect', 'panel:true']);
        });

        it('should be evaluated after the updated callback', () => {
            @DNA.customElement('test-behaviors-26')
            class TestElement extends DNA.Component {
                @DNA.state()
                open = false;

                @DNA.state({ update: false })
                ready = false;

                @DNA.behavior()
                always = createBehavior(log, 'always');

                @DNA.behavior({ when: (host: TestElement) => host.open })
                rendered = createBehavior(log, 'rendered');

                @DNA.behavior({ when: (host: TestElement) => host.ready })
                notRendered = createBehavior(log, 'notRendered');

                updatedCallback() {
                    super.updatedCallback();
                    log.push('updated');
                    this.ready = this.open;
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            expect(log).toEqual(['updated', 'always:connect']);

            log.splice(0);
            element.open = true;
            expect(log).toEqual(['updated', 'rendered:connect', 'notRendered:connect']);

            log.splice(0);
            element.assign({ open: false });
            expect(log).toEqual(['updated', 'rendered:disconnect', 'notRendered:disconnect']);
        });

        it('should be evaluated at the end of an update requested by the updated callback', () => {
            @DNA.customElement('test-behaviors-nested-update')
            class TestElement extends DNA.Component {
                @DNA.state()
                open = false;

                @DNA.state()
                size = 0;

                @DNA.behavior({ when: (host: TestElement) => host.open })
                test = createBehavior(log, 'test');

                render() {
                    return <span>{this.size}</span>;
                }

                updatedCallback() {
                    super.updatedCallback();
                    log.push(`start ${this.textContent}`);
                    this.size = this.open ? 1 : 0;
                    log.push('end');
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            log.splice(0);
            element.open = true;
            expect(log).toEqual(['start 0', 'start 1', 'end', 'test:connect', 'end']);

            log.splice(0);
            element.open = false;
            expect(log).toEqual(['start 1', 'start 0', 'end', 'test:disconnect', 'end']);
        });

        it('should be evaluated for the properties that do not render', () => {
            @DNA.customElement('test-behaviors-22')
            class TestElement extends DNA.Component {
                @DNA.state({ update: false })
                active = false;

                @DNA.behavior({ when: (host: TestElement) => host.active })
                test = createBehavior(log, 'test');
            }

            const element = new TestElement();
            wrapper.append(element);
            const render = vi.spyOn(element, 'render');
            element.active = true;
            expect(log).toEqual(['test:connect']);
            expect(render).not.toHaveBeenCalled();
        });

        it('should be evaluated once for the changes assigned together', () => {
            const when = vi.fn((host: TestElement) => host.first !== host.second);

            @DNA.customElement('test-behaviors-23')
            class TestElement extends DNA.Component {
                @DNA.property()
                first = 1;

                @DNA.property()
                second = 1;

                @DNA.behavior({ when })
                test = createBehavior(log, 'test');
            }

            const element = new TestElement();
            wrapper.append(element);
            when.mockClear();
            element.assign({ first: 2, second: 2 });
            expect(when).toHaveBeenCalledOnce();
            expect(log).toEqual([]);

            when.mockClear();
            element.first = 3;
            expect(when).toHaveBeenCalledOnce();
            expect(log).toEqual(['test:connect']);
        });

        it('should be evaluated also when the render throws', () => {
            @DNA.customElement('test-behaviors-24')
            class TestElement extends DNA.Component {
                @DNA.property({ type: Boolean })
                disabled = false;

                @DNA.behavior({ when: (host: TestElement) => !host.disabled })
                test = createBehavior(log, 'test');

                render() {
                    if (this.disabled) {
                        throw new Error('Test error');
                    }
                    return null;
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            expect(() => {
                element.disabled = true;
            }).toThrow('Test error');
            expect(log).toEqual(['test:connect', 'test:disconnect']);
        });

        it('should support behaviors that change the state they depend on', () => {
            @DNA.customElement('test-behaviors-25')
            class TestElement extends DNA.Component {
                @DNA.state()
                protected dragging = false;

                @DNA.behavior()
                drag = createBehavior(log, 'drag', {
                    connect: () => {
                        this.dragging = true;
                    },
                });

                @DNA.behavior({ when: (host: TestElement) => !host.dragging })
                swipe = createBehavior(log, 'swipe');
            }

            wrapper.append(new TestElement());
            expect(log).toEqual(['drag:connect']);
        });
    });

    describe('update', () => {
        const createUpdatable = (name = 'test', update?: () => void) =>
            Object.assign(createBehavior(log, name), {
                update: vi.fn(() => {
                    log.push(`${name}:update`);
                    update?.();
                }),
            });

        it('should run after every render, but not after the one that connects', () => {
            @DNA.customElement('test-behaviors-update-1')
            class TestElement extends DNA.Component {
                @DNA.property({ type: Number })
                value = 0;

                @DNA.property({ type: Number, update: false })
                silent = 0;

                @DNA.behavior()
                test = createUpdatable('test', () => log.push(this.textContent ?? ''));

                updatedCallback() {
                    super.updatedCallback();
                    log.push('updatedCallback');
                }

                render() {
                    return <span>{this.value}</span>;
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            expect(log).toEqual(['updatedCallback', 'test:connect']);

            log.length = 0;
            element.value = 1;
            expect(log).toEqual(['updatedCallback', 'test:update', '1']);

            log.length = 0;
            element.silent = 1;
            expect(log).toEqual([]);

            element.assign({ value: 2, silent: 2 });
            expect(log).toEqual(['updatedCallback', 'test:update', '2']);

            log.length = 0;
            element.remove();
            element.value = 3;
            expect(log).toEqual(['test:disconnect']);

            log.length = 0;
            wrapper.append(element);
            expect(log).toEqual(['updatedCallback', 'test:connect']);
        });

        it('should run only while the condition is true', () => {
            @DNA.customElement('test-behaviors-update-2')
            class TestElement extends DNA.Component {
                @DNA.property({ type: Boolean })
                open = false;

                @DNA.behavior({ when: (host: TestElement) => host.open })
                test = createUpdatable();
            }

            const element = new TestElement();
            wrapper.append(element);
            element.requestUpdate();
            expect(log).toEqual([]);

            element.open = true;
            expect(log).toEqual(['test:connect']);

            element.requestUpdate();
            expect(log).toEqual(['test:connect', 'test:update']);

            element.open = false;
            expect(log).toEqual(['test:connect', 'test:update', 'test:disconnect']);
        });

        it('should run for a render forced while the changes are collected', () => {
            @DNA.customElement('test-behaviors-update-3')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                test = createUpdatable();
            }

            const element = new TestElement();
            wrapper.append(element);
            element.collectUpdatesStart();
            element.forceUpdate();
            expect(element.test.update).not.toHaveBeenCalled();
            element.collectUpdatesEnd();
            expect(element.test.update).toHaveBeenCalledOnce();
        });

        it('should support behaviors that change the state', () => {
            @DNA.customElement('test-behaviors-update-4')
            class TestElement extends DNA.Component {
                @DNA.state({ type: Number })
                size = 0;

                @DNA.behavior()
                test = createUpdatable('test', () => {
                    this.size = 2;
                });

                render() {
                    return <span>{this.size}</span>;
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            element.requestUpdate();
            expect(element.textContent).toBe('2');
            expect(element.test.update).toHaveBeenCalledTimes(2);
        });

        it('should update the others if a behavior throws', () => {
            @DNA.customElement('test-behaviors-update-5')
            class TestElement extends DNA.Component {
                @DNA.behavior()
                first = createUpdatable('first', () => {
                    throw new Error('update error');
                });

                @DNA.behavior()
                second = createUpdatable('second');
            }

            const element = new TestElement();
            wrapper.append(element);
            expect(() => element.requestUpdate()).toThrow('update error');
            expect(element.second.update).toHaveBeenCalledOnce();
        });

        it('should not run after a render that throws', () => {
            @DNA.customElement('test-behaviors-update-6')
            class TestElement extends DNA.Component {
                broken = false;

                @DNA.behavior()
                test = createUpdatable();

                render() {
                    if (this.broken) {
                        throw new Error('render error');
                    }
                    return <span />;
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            element.broken = true;
            expect(() => element.requestUpdate()).toThrow('render error');
            expect(element.test.update).not.toHaveBeenCalled();
        });
    });

    describe('eager', () => {
        const define = (name: string, eager: boolean | undefined) => {
            @DNA.customElement(name)
            class TestElement extends DNA.Component {
                @DNA.property({ type: Boolean, event: 'openchange' })
                open = false;

                @DNA.property({ type: Boolean })
                disabled = false;

                @DNA.behavior({ when: (host: TestElement) => host.open && !host.disabled, eager })
                test = createBehavior(log, 'test');

                @DNA.observe('open')
                onOpenChange() {
                    log.push('observer');
                }

                render() {
                    log.push('render');
                    return null;
                }
            }

            const element = new TestElement();
            element.addEventListener('openchange', () => log.push('event'));
            wrapper.append(element);
            log.length = 0;
            return element;
        };

        it('should disconnect before the observers and connect after the render', () => {
            const element = define('test-behaviors-60', true);
            element.open = true;
            expect(log).toEqual(['observer', 'event', 'render', 'test:connect']);

            log.length = 0;
            element.open = false;
            expect(log).toEqual(['test:disconnect', 'observer', 'event', 'render']);
        });

        it('should disconnect after the render without the option', () => {
            const element = define('test-behaviors-61', undefined);
            element.open = true;
            log.length = 0;
            element.open = false;
            expect(log).toEqual(['observer', 'event', 'render', 'test:disconnect']);
        });

        it('should disconnect before the observers while the changes are collected', () => {
            const element = define('test-behaviors-62', true);
            element.assign({ open: true, disabled: false });
            expect(log).toEqual(['observer', 'event', 'render', 'test:connect']);

            log.length = 0;
            element.assign({ open: false, disabled: true });
            expect(log).toEqual(['test:disconnect', 'observer', 'event', 'render']);
        });

        it('should disconnect before the observers when a parent renders the property', () => {
            const element = define('test-behaviors-63', true);
            const update = (open: boolean) => DNA.render(DNA.h(element, { open }), wrapper);
            update(true);
            expect(log.at(-1)).toBe('test:connect');

            log.length = 0;
            update(false);
            expect(log.slice(0, 2)).toEqual(['test:disconnect', 'observer']);
        });

        it('should connect again if the condition is false only for a part of the changes', () => {
            const element = define('test-behaviors-64', true);
            element.open = true;
            log.length = 0;
            element.collectUpdatesStart();
            element.disabled = true;
            element.disabled = false;
            expect(log).toEqual(['test:disconnect']);
            element.collectUpdatesEnd();
            expect(log).toEqual(['test:disconnect', 'render', 'test:connect']);
        });

        it('should follow the state changed while the component is disconnected from the page', () => {
            @DNA.customElement('test-behaviors-65')
            class TestElement extends DNA.Component {
                @DNA.state({ type: Boolean, update: false })
                protected settled = true;

                @DNA.behavior({ when: (host: TestElement) => host.settled, eager: true })
                test = createBehavior(log, 'test');

                disconnectedCallback() {
                    this.settled = false;
                    log.push('close');
                    super.disconnectedCallback();
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            element.remove();
            expect(log).toEqual(['test:connect', 'test:disconnect', 'close']);
        });

        it('should work with addBehavior', () => {
            const element = define('test-behaviors-66', undefined);
            element.addBehavior(createBehavior(log, 'added'), { when: (host) => host.open, eager: true });
            element.open = true;
            log.length = 0;
            element.open = false;
            expect(log).toEqual(['added:disconnect', 'observer', 'event', 'render', 'test:disconnect']);
        });
    });

    describe('#addBehavior', () => {
        it('should bind the behavior of a field without decorators', () => {
            const TestElement = DNA.define(
                'test-behaviors-30',
                class extends DNA.Component {
                    test = this.addBehavior(createBehavior(log, 'test'));
                }
            );

            const element = new TestElement();
            wrapper.append(element);
            element.remove();
            expect(element.test.connect).toHaveBeenCalledOnce();
            expect(log).toEqual(['test:connect', 'test:disconnect']);
        });

        it('should connect at once if the component is connected', () => {
            const TestElement = DNA.define('test-behaviors-31', class extends DNA.Component {});
            const element = new TestElement();
            const test = createBehavior(log, 'test');
            wrapper.append(element);
            expect(element.addBehavior(test)).toBe(test);
            expect(log).toEqual(['test:connect']);
            element.remove();
            expect(log).toEqual(['test:connect', 'test:disconnect']);
        });

        it('should wait for the end of the render', () => {
            @DNA.customElement('test-behaviors-32')
            class TestElement extends DNA.Component {
                @DNA.property({ type: Boolean })
                added = false;

                render() {
                    if (this.added) {
                        this.addBehavior(createBehavior(log, 'test'));
                        log.push('render');
                    }
                    return null;
                }
            }

            const element = new TestElement();
            wrapper.append(element);
            element.added = true;
            expect(log).toEqual(['render', 'test:connect']);
        });

        it('should throw if the behavior is not valid or already added', () => {
            const TestElement = DNA.define('test-behaviors-33', class extends DNA.Component {});
            const element = new TestElement();
            const test = createBehavior(log);
            element.addBehavior(test);
            expect(() => element.addBehavior(test)).toThrow('already been added');
            expect(() => element.addBehavior({ connect: vi.fn() } as unknown as DNA.Behavior)).toThrow(TypeError);
            expect(() => element.addBehavior(undefined as unknown as DNA.Behavior)).toThrow(TypeError);
        });
    });

    describe('#removeBehavior', () => {
        it('should disconnect the behavior for good', () => {
            const TestElement = DNA.define('test-behaviors-40', class extends DNA.Component {});
            const element = new TestElement();
            const test = element.addBehavior(createBehavior(log, 'test'));
            wrapper.append(element);
            element.removeBehavior(test);
            element.removeBehavior(test);
            wrapper.append(element);
            expect(log).toEqual(['test:connect', 'test:disconnect']);
        });
    });

    describe('decorators', () => {
        it('should support babel decorators', () => {
            const TestElement = _decorate(
                [DNA.customElement('test-behaviors-50')],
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
                                kind: 'field',
                                decorators: [DNA.behavior()],
                                key: 'test',
                                value() {
                                    return createBehavior(log, 'test');
                                },
                            },
                        ],
                    };
                },
                DNA.Component
            );

            const element = new TestElement();
            wrapper.append(element);
            element.remove();
            expect(log).toEqual(['test:connect', 'test:disconnect']);
        });

        it('should support standard decorators', () => {
            const metadata = {};
            class TestElement extends DNA.Component {
                static [Symbol.metadata] = metadata;
                test = createBehavior(log, 'test');
            }
            DNA.behavior()(undefined, { kind: 'field', name: 'test', metadata, static: false, private: false });
            const Test = DNA.define('test-behaviors-51', TestElement);

            const element = new Test();
            wrapper.append(element);
            element.remove();
            expect(log).toEqual(['test:connect', 'test:disconnect']);
        });

        it('should throw on private fields and methods', () => {
            const context = { kind: 'field', name: 'test', metadata: {}, static: false, private: false };
            expect(() => DNA.behavior()(undefined, { ...context, private: true })).toThrow(TypeError);
            expect(() => DNA.behavior()(undefined, { ...context, static: true })).toThrow(TypeError);
            expect(() => DNA.behavior()(undefined, { ...context, kind: 'method' })).toThrow(TypeError);
        });
    });
});
