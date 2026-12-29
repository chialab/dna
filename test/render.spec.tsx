import * as DNA from '@chialab/dna';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe(
    'render',
    () => {
        let wrapper: HTMLElement;
        beforeEach(() => {
            wrapper = document.createElement('div');
            document.body.appendChild(wrapper);
        });

        afterEach(() => {
            document.body.removeChild(wrapper);
        });

        describe('render', () => {
            it('should render string', () => {
                expect(DNA.render('hello')).toHaveProperty('textContent', 'hello');
            });

            it('should render HTML string as simple string', () => {
                expect(DNA.render('<h1>hello</h1>')).toHaveProperty('textContent', '<h1>hello</h1>');
            });

            it('should render number', () => {
                expect(DNA.render(42)).toHaveProperty('textContent', '42');
            });

            it('should render boolean', () => {
                expect(DNA.render(true)).toHaveProperty('textContent', 'true');
                expect(DNA.render(false)).toBeUndefined();
            });

            it('should render undefined', () => {
                expect(DNA.render(undefined)).toBeUndefined();
            });

            it('should render null', () => {
                expect(DNA.render(null)).toBeUndefined();
            });

            it('should render hyper function', () => {
                const ul = DNA.render(
                    <ul class="list">
                        <li>One</li>
                        <li>Two</li>
                    </ul>
                ) as HTMLElement;
                expect(ul.childNodes).toHaveLength(2);
                expect(ul.querySelector('li:nth-child(1)')).toHaveProperty('textContent', 'One');
                expect(ul.querySelector('li:nth-child(2)')).toHaveProperty('textContent', 'Two');
            });

            it('should render a text node', () => {
                expect(DNA.render(document.createTextNode('Hello'))).toHaveProperty('textContent', 'Hello');
            });

            it('should render an element node', () => {
                expect(DNA.render(document.createElement('div'))).toHaveProperty('tagName', 'DIV');
            });

            it('should render an element node using the `ref` property', () => {
                const div = document.createElement('div');
                div.setAttribute('class', 'test');
                div.innerHTML = '<span>test</span>';
                DNA.render(
                    <div>
                        <div
                            ref={div}
                            id="test"
                        />
                    </div>
                );
                expect(div).toHaveProperty('id', 'test');
                expect(div).toHaveProperty('className', 'test');
                expect(div).toHaveProperty('textContent', 'test');
                expect(div.childNodes).toHaveLength(1);
                expect(div.parentNode).toHaveProperty('tagName', 'DIV');
            });

            it('should render an element node using the `h` helper', () => {
                const div = document.createElement('div');
                div.setAttribute('class', 'test');
                div.innerHTML = '<span>test</span>';
                DNA.render(DNA.html`<div><${div} id="test" /></div>`);
                expect(div).toHaveProperty('id', 'test');
                expect(div).toHaveProperty('className', 'test');
                expect(div).toHaveProperty('textContent', 'test');
                expect(div.childNodes).toHaveLength(1);
                expect(div.parentNode).toHaveProperty('tagName', 'DIV');
            });

            it('should render an element node using the `h` helper inside a component', () => {
                @DNA.customElement('test-render-1')
                class TestElement extends DNA.Component {
                    render() {
                        return this.childNodesBySlot().map((node) => DNA.html`<div ref=${node} id="test" />`);
                    }
                }

                @DNA.customElement('test-render-2')
                class TestElement2 extends DNA.Component {
                    render() {
                        return (
                            <test-render-1>
                                <div
                                    class="test"
                                    key={0}>
                                    test
                                </div>
                                <div
                                    class="test"
                                    key={1}>
                                    test
                                </div>
                            </test-render-1>
                        );
                    }
                }

                const root = DNA.render(<test-render-2 />, wrapper) as TestElement2;
                const element = wrapper.querySelector('test-render-1') as TestElement;
                const divs = [element.children[0], element.children[1]];
                // force renders in order to check if keyed elements are respected
                root.forceUpdate();
                element.forceUpdate();
                expect(element).toBe(wrapper.querySelector('test-render-1'));
                expect(element.children[0]).toBe(divs[0]);
                expect(element.children[1]).toBe(divs[1]);

                divs.forEach((div) => {
                    expect(div).toHaveProperty('id', 'test');
                    expect(div).toHaveProperty('className', 'test');
                    expect(div).toHaveProperty('textContent', 'test');
                    expect(div.childNodes).toHaveLength(1);
                });
            });

            it('should render mixed content', () => {
                DNA.render(
                    <>
                        {'hello'}
                        {'world'}
                        {true}
                        <ul class="list">
                            <li>One</li>
                            <li>Two</li>
                        </ul>
                        {document.createTextNode('Hello')}
                        {document.createElement('div')}
                    </>,
                    wrapper
                );
                expect(wrapper.childNodes).toHaveLength(6);
            });

            it('should render component function', () => {
                const Test: DNA.FunctionComponent = () => (
                    <>
                        {'hello'}
                        {'world'}
                        {true}
                        <ul class="list">
                            <li>One</li>
                            <li>Two</li>
                        </ul>
                        {document.createTextNode('Hello')}
                        {document.createElement('div')}
                    </>
                );

                DNA.render(<Test />, wrapper);
                expect(wrapper.childNodes).toHaveLength(7);
            });

            it('should render component function with keys', () => {
                const Test: DNA.FunctionComponent = () => (
                    <>
                        {'hello'} {'world'}
                    </>
                );
                DNA.render(
                    <>
                        <Test key={1} />
                        <Test key={2} />
                    </>,
                    wrapper
                );
                expect(wrapper.childNodes).toHaveLength(8);
                const [, , , , comment, text1, , text2] = Array.from(wrapper.childNodes);
                DNA.render(<Test key={2} />, wrapper);
                expect(wrapper.childNodes).toHaveLength(4);
                expect(wrapper.childNodes[0]).toBe(comment);
                expect(wrapper.childNodes[1]).toBe(text1);
                expect(wrapper.childNodes[3]).toBe(text2);
            });

            it('should re-render component function only', async () => {
                const render1 = vi.fn();
                const render2 = vi.fn();

                const Test: DNA.FunctionComponent = () => {
                    render1();
                    return 'hello';
                };

                const Clock: DNA.FunctionComponent = (props, { useState }) => {
                    render2();
                    const [count, setCount] = useState(1);
                    if (count === 1) {
                        setTimeout(() => {
                            setCount(count + 1);
                        }, 200);
                    }

                    return count;
                };

                DNA.render(
                    <>
                        <Test />
                        <Clock />
                    </>,
                    wrapper
                );
                expect(wrapper.childNodes).toHaveLength(4);
                expect(wrapper.childNodes[1]).toHaveProperty('textContent', 'hello');
                expect(wrapper.childNodes[3]).toHaveProperty('textContent', '1');
                await new Promise((r) => setTimeout(r, 500));
                expect(wrapper.childNodes[1]).toHaveProperty('textContent', 'hello');
                expect(wrapper.childNodes[3]).toHaveProperty('textContent', '2');
                expect(render1).toHaveBeenCalledOnce();
                expect(render2).toHaveBeenCalledTimes(2);
            });

            it('should re-render component function only with keys', async () => {
                const render1 = vi.fn();
                const render2 = vi.fn();

                const Test: DNA.FunctionComponent = () => {
                    render1();
                    return 'hello';
                };

                const Counter: DNA.FunctionComponent = (props, { useState }) => {
                    render2();
                    const [count, setCount] = useState(1);
                    return (
                        <button
                            type="button"
                            onclick={() => setCount(count + 1)}>
                            {count}
                        </button>
                    );
                };

                DNA.render(
                    <>
                        <Test key={1} />
                        <Counter key={2} />
                    </>,
                    wrapper
                );
                expect(wrapper.childNodes).toHaveLength(4);
                expect(wrapper.childNodes[1]).toHaveProperty('textContent', 'hello');
                expect(wrapper.childNodes[3]).toHaveProperty('textContent', '1');
                const button = wrapper.childNodes[3] as HTMLButtonElement;
                button.click();
                expect(wrapper.childNodes[1]).toHaveProperty('textContent', 'hello');
                expect(wrapper.childNodes[3]).toHaveProperty('textContent', '2');
                expect(wrapper.childNodes[3]).toBe(button);
                expect(render1).toHaveBeenCalledOnce();
                expect(render2).toHaveBeenCalledTimes(2);
            });

            it('should add nodes', () => {
                const list = DNA.render(
                    <ul class="list">
                        <li>One</li>
                        <li>Two</li>
                    </ul>,
                    wrapper
                ) as HTMLElement;
                const children = list.childNodes;
                expect(children).toHaveLength(2);
                DNA.render(
                    <ul class="list">
                        <li>One</li>
                        <li>Two</li>
                        <li>Three</li>
                        <li>Four</li>
                    </ul>,
                    wrapper
                );
                const newChildren = list.childNodes;
                expect(newChildren).toHaveLength(4);
                expect(children[0]).toBe(newChildren[0]);
                expect(children[1]).toBe(newChildren[1]);
            });

            it('should remove nodes', () => {
                DNA.render(
                    <ul class="list">
                        <li>One</li>
                        <li>Two</li>
                        <li>Three</li>
                        <li>Four</li>
                    </ul>,
                    wrapper
                );
                const list = wrapper.querySelector('ul.list') as HTMLElement;
                const children = Array.from(list.childNodes);
                expect(children).toHaveLength(4);
                DNA.render(
                    <ul class="list">
                        <li>One</li>
                        <li>Two</li>
                    </ul>,
                    wrapper
                );
                const newChildren = list.childNodes;
                expect(newChildren).toHaveLength(2);
                expect(children[0]).toBe(newChildren[0]);
                expect(children[1]).toBe(newChildren[1]);
            });

            it('should not thrown if element has been removed by a DOM operation outside of render cycle', () => {
                DNA.render(
                    <ul class="list">
                        <li>One</li>
                        <li>Two</li>
                        <li>Three</li>
                        <li>Four</li>
                    </ul>,
                    wrapper
                );
                const ul = wrapper.querySelector('ul.list') as HTMLElement;
                ul.removeChild(ul.lastChild as Node);
                expect(() => {
                    DNA.render(
                        <ul class="list">
                            <li>One</li>
                            <li>Two</li>
                            <li>Three</li>
                        </ul>,
                        wrapper
                    );
                }).not.toThrow();
                expect(ul.childNodes).toHaveLength(3);
            });

            it('should render the elements after a list when one of its nodes is moved elsewhere', () => {
                const List = DNA.define(
                    'test-render-moved-ref',
                    class extends DNA.Component {
                        render() {
                            return (
                                <ul>
                                    {this.childNodesBySlot().map((node) => (
                                        <li ref={node as HTMLElement} />
                                    ))}
                                    <li class="last" />
                                </ul>
                            );
                        }
                    }
                );
                const list = new List();
                const nodes = [1, 2, 3].map(() => document.createElement('li'));
                list.append(...nodes);
                const other = document.createElement('ul');
                wrapper.append(list, other);
                const ul = list.querySelector('ul') as HTMLElement;

                nodes.forEach((node, index) => {
                    expect(() => other.append(node)).not.toThrow();
                    expect(Array.from(ul.children)).toEqual([...nodes.slice(index + 1), ul.querySelector('.last')]);
                    expect(ul.querySelectorAll('.last')).toHaveLength(1);
                });
                expect(Array.from(other.children)).toEqual(nodes);

                list.append(...nodes);
                expect(Array.from(ul.children)).toEqual([...nodes, ul.querySelector('.last')]);
                expect(other.children).toHaveLength(0);
            });

            it('should reorder a fragment when the node that follows it is moved elsewhere', () => {
                let rotate: ((value: boolean) => unknown) | undefined;
                const Items = () => {
                    const [rotated, setRotated] = DNA.useState(false);
                    rotate = setRotated;
                    return (rotated ? ['b', 'c', 'a'] : ['a', 'b', 'c']).map((key) => <li key={key}>{key}</li>);
                };
                const node = document.createElement('li');
                const list = DNA.render(
                    <ul>
                        <Items />
                        <li ref={node} />
                        <li>last</li>
                    </ul>,
                    wrapper
                ) as HTMLElement;
                const other = document.createElement('ul');
                other.append(node);
                expect(() => rotate?.(true)).not.toThrow();
                expect(Array.from(list.children, (item) => item.textContent)).toEqual(['b', 'c', 'a', 'last']);
                expect(node.parentNode).toBe(other);
            });

            it('should remove nodes inside component', () => {
                const Parent = DNA.define(
                    'test-render-14',
                    class extends DNA.Component {
                        render() {
                            return this.childNodesBySlot().map((node) => <div ref={node as HTMLElement} />);
                        }
                    }
                );
                DNA.define('test-render-15', class extends DNA.Component {});
                const list = new Parent();
                wrapper.appendChild(list);
                DNA.render(
                    <>
                        <test-render-15>One</test-render-15>
                        <test-render-15>Two</test-render-15>
                        <test-render-15>Three</test-render-15>
                        <test-render-15>Four</test-render-15>
                    </>,
                    list
                );
                const children = Array.from(list.childNodes);
                expect(children).toHaveLength(4);
                DNA.render(
                    <>
                        <test-render-15>One</test-render-15>
                        <test-render-15>Two</test-render-15>
                    </>,
                    list
                );
                const newChildren = list.childNodes;
                expect(newChildren).toHaveLength(2);
                expect(children[0]).toBe(newChildren[0]);
                expect(children[1]).toBe(newChildren[1]);
            });

            it('should diff a node passed by reference that is rendered again against what was written on it', () => {
                const node = document.createElement('button');
                const template = (title?: string) => (
                    <button
                        ref={node}
                        type="button"
                        class="item"
                        title={title}
                    />
                );
                DNA.render(template('Item'), wrapper);
                expect(node.getAttribute('class')).toBe('item');
                expect(node.getAttribute('title')).toBe('Item');

                // the node keeps what the template wrote on it
                DNA.render(null, wrapper);
                expect(node.parentNode).toBeNull();
                expect(node.getAttribute('class')).toBe('item');
                expect(node.getAttribute('title')).toBe('Item');

                DNA.render(template(), wrapper);
                expect(node.getAttribute('class')).toBe('item');
                expect(node.hasAttribute('title')).toBe(false);
            });

            it('should keep the properties of a node passed by reference that moves to another parent', () => {
                const node = document.createElement('div');
                const template = (withHeader: boolean) => (
                    <>
                        {withHeader && <section />}
                        <section>
                            <div
                                ref={node}
                                title={withHeader ? 'Item' : undefined}
                            />
                        </section>
                    </>
                );
                DNA.render(template(true), wrapper);
                expect(node.getAttribute('title')).toBe('Item');

                // the first section is the one that is kept, and the node moves into it
                DNA.render(template(false), wrapper);
                expect(wrapper.children).toHaveLength(1);
                expect(node.parentNode).toBe(wrapper.children[0]);
                expect(node.hasAttribute('title')).toBe(false);
            });

            it('should keep the properties of a node passed by reference that a previous parent has already dropped', () => {
                const node = document.createElement('div');
                const template = (first: boolean, title?: string) => (
                    <>
                        <section>
                            {first && (
                                <div
                                    ref={node}
                                    title="Item"
                                />
                            )}
                        </section>
                        <section>
                            {!first && (
                                <div
                                    ref={node}
                                    title={title}
                                />
                            )}
                        </section>
                    </>
                );
                DNA.render(template(true), wrapper);
                expect(node.getAttribute('title')).toBe('Item');

                // the first section drops the node before the second one renders it
                DNA.render(template(false), wrapper);
                expect(node.parentNode).toBe(wrapper.children[1]);
                expect(node.hasAttribute('title')).toBe(false);

                DNA.render(template(true), wrapper);
                DNA.render(template(false, 'Moved'), wrapper);
                // the context left behind is not released over the properties set after the move
                expect(node.getAttribute('title')).toBe('Moved');
            });

            it('should keep the listeners of a node passed by reference that moves to another parent', () => {
                const node = document.createElement('button');
                const listener = vi.fn();
                const template = (first: boolean) => (
                    <>
                        <section>
                            {first && (
                                <button
                                    type="button"
                                    ref={node}
                                    on:click={listener}
                                />
                            )}
                        </section>
                        <section>
                            {!first && (
                                <button
                                    type="button"
                                    ref={node}
                                    on:click={listener}
                                />
                            )}
                        </section>
                    </>
                );
                DNA.render(template(true), wrapper);
                DNA.render(template(false), wrapper);
                expect(node.parentNode).toBe(wrapper.children[1]);
                node.click();
                expect(listener).toHaveBeenCalledOnce();
            });

            it('should not leave the properties of a node passed by reference when a component is connected again', () => {
                const Parent = DNA.define(
                    'test-render-17',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                expanded: {
                                    type: Boolean,
                                },
                            };
                        }

                        declare expanded: boolean;

                        render() {
                            return (
                                <div class="wrapper">
                                    {this.childNodesBySlot().map((node) => (
                                        <div
                                            ref={node as HTMLElement}
                                            role={this.expanded ? undefined : 'tabpanel'}
                                        />
                                    ))}
                                </div>
                            );
                        }
                    }
                );
                const element = new Parent();
                const child = DNA.render(<div>Item</div>, element) as HTMLElement;
                wrapper.appendChild(element);
                expect(child.getAttribute('role')).toBe('tabpanel');

                // the component renders from scratch once connected again
                wrapper.removeChild(element);
                element.expanded = true;
                wrapper.appendChild(element);
                expect(child.hasAttribute('role')).toBe(false);
            });

            it('should keep the properties of a node passed by reference while a component is disconnected', () => {
                const Parent = DNA.define(
                    'test-render-18',
                    class extends DNA.Component {
                        render() {
                            return (
                                <div class="wrapper">
                                    {this.childNodesBySlot().map((node) => (
                                        <input
                                            ref={node as HTMLInputElement}
                                            title="Item"
                                            size={4}
                                        />
                                    ))}
                                </div>
                            );
                        }
                    }
                );
                const element = new Parent();
                const child = DNA.render(<input />, element) as HTMLInputElement;
                wrapper.appendChild(element);
                expect(child.getAttribute('title')).toBe('Item');
                expect(child.size).toBe(4);

                // assigning `undefined` to the size of an input would also throw
                wrapper.removeChild(element);
                expect(child.getAttribute('title')).toBe('Item');
                expect(child.size).toBe(4);

                wrapper.appendChild(element);
                expect(child.getAttribute('title')).toBe('Item');
                expect(child.size).toBe(4);
            });

            it('should keep the properties of a node passed by reference at the root of a component that is connected again', () => {
                const Parent = DNA.define(
                    'test-render-19',
                    class extends DNA.Component {
                        static get properties() {
                            return {
                                expanded: {
                                    type: Boolean,
                                },
                            };
                        }

                        declare expanded: boolean;

                        render() {
                            return this.childNodesBySlot().map((node) => (
                                <div
                                    ref={node as HTMLElement}
                                    title="Item"
                                    role={this.expanded ? undefined : 'tabpanel'}
                                />
                            ));
                        }
                    }
                );
                const element = new Parent();
                const child = DNA.render(<div>Item</div>, element) as HTMLElement;
                wrapper.appendChild(element);
                expect(child.getAttribute('title')).toBe('Item');
                expect(child.getAttribute('role')).toBe('tabpanel');

                wrapper.removeChild(element);
                element.expanded = true;
                wrapper.appendChild(element);
                expect(child.getAttribute('title')).toBe('Item');
                expect(child.hasAttribute('role')).toBe(false);
            });

            it('should update nodes', () => {
                DNA.render(
                    <ul class="list">
                        <li>One</li>
                        <li>Two</li>
                        <li>Three</li>
                        <li>Four</li>
                        <li>{5}</li>
                        <li>6</li>
                    </ul>,
                    wrapper
                );
                const list = wrapper.querySelector('ul.list') as HTMLElement;
                const children = list.childNodes;
                expect(children[0]).toHaveProperty('textContent', 'One');
                expect(children[1]).toHaveProperty('textContent', 'Two');
                expect(children[2]).toHaveProperty('textContent', 'Three');
                expect(children[3]).toHaveProperty('textContent', 'Four');
                expect(children[4]).toHaveProperty('textContent', '5');
                expect(children[5]).toHaveProperty('textContent', '6');
                DNA.render(
                    <ul class="list">
                        <li>Seven</li>
                        <li>Eight</li>
                        <li>Nine</li>
                        <li>Ten</li>
                        <li>{11}</li>
                        <li>{12}</li>
                    </ul>,
                    wrapper
                );
                const newChildren = list.childNodes;
                expect(children[0]).toBe(newChildren[0]);
                expect(children[1]).toBe(newChildren[1]);
                expect(children[2]).toBe(newChildren[2]);
                expect(children[3]).toBe(newChildren[3]);
                expect(children[4]).toBe(newChildren[4]);
                expect(children[5]).toBe(newChildren[5]);
                expect(children[0]).toHaveProperty('textContent', 'Seven');
                expect(children[1]).toHaveProperty('textContent', 'Eight');
                expect(children[2]).toHaveProperty('textContent', 'Nine');
                expect(children[3]).toHaveProperty('textContent', 'Ten');
                expect(children[4]).toHaveProperty('textContent', '11');
                expect(children[5]).toHaveProperty('textContent', '12');
            });

            it('should update add and remove attributes', () => {
                DNA.render(
                    <div
                        // @ts-expect-error We are testing if the attribute is handled
                        prop1="test1"
                        prop2={2}
                    />,
                    wrapper
                );
                const element = wrapper.children[0];
                expect(element.getAttribute('prop1')).toBe('test1');
                expect(element.getAttribute('prop2')).toBe('2');
                DNA.render(
                    <div
                        // @ts-expect-error We are testing if the attribute is handled
                        prop1="test1"
                        prop3={true}
                    />,
                    wrapper
                );
                expect(element.getAttribute('prop1')).toBe('test1');
                expect(element.getAttribute('prop2')).toBeNull();
                expect(element.getAttribute('prop3')).toBe('');
            });

            it('should add and remove native listeners', () => {
                const listener = vi.fn();
                // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Testing listeners
                // biome-ignore lint/a11y/noStaticElementInteractions: Testing listeners
                DNA.render(<div onclick={listener} />, wrapper);
                const element = wrapper.children[0] as HTMLElement;
                expect(listener).not.toHaveBeenCalled();
                element.click();
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledOnce();
                DNA.render(<div onclick={undefined} />, wrapper);
                element.click();
                expect(listener).toHaveBeenCalledOnce();
            });

            it('should add and remove custom listeners', () => {
                const listener = vi.fn();
                DNA.render(<div on:custom={listener} />, wrapper);
                const element = wrapper.children[0] as HTMLElement;
                expect(listener).not.toHaveBeenCalled();
                DNA.dispatchEvent(element, 'custom');
                expect(listener).toHaveBeenCalled();
                expect(listener).toHaveBeenCalledOnce();
                DNA.render(<div on:custom={undefined} />, wrapper);
                element.click();
                expect(listener).toHaveBeenCalledOnce();
            });

            it('should update native properties', () => {
                DNA.render(
                    <form>
                        <input
                            type="radio"
                            name="test"
                            value="1"
                            checked={false}
                        />
                        <input
                            type="radio"
                            name="test"
                            value="2"
                            checked={false}
                        />
                    </form>,
                    wrapper
                );
                const element = wrapper.querySelector('input[value="2"]') as HTMLInputElement;
                expect(element.getAttribute('checked')).toBeNull();
                expect(element.checked).toBe(false);
                element.checked = true;
                expect(element.checked).toBe(true);
                DNA.render(
                    <form>
                        <input
                            type="radio"
                            name="test"
                            value="1"
                            checked={false}
                        />
                        <input
                            type="radio"
                            name="test"
                            value="2"
                            checked={false}
                        />
                    </form>,
                    wrapper
                );
                expect(element.getAttribute('checked')).toBeNull();
                expect(element.checked).toBe(false);

                DNA.render(
                    <img
                        src=""
                        alt=""
                    />,
                    wrapper
                );
                const img = wrapper.querySelector('img') as HTMLImageElement;
                expect(img.draggable).toBe(true);
                DNA.render(
                    <img
                        src=""
                        alt=""
                        draggable={false}
                    />,
                    wrapper
                );
                expect(img.draggable).toBe(false);

                expect(() => DNA.render(<svg width={12} />, wrapper)).not.throw();
                const svg = wrapper.querySelector('svg') as SVGSVGElement;
                expect(svg.getAttribute('width')).toBe('12');
            });

            it('should leave nothing behind when a property is no longer declared', () => {
                DNA.render(
                    <p
                        title="t"
                        hidden
                    />,
                    wrapper
                );
                const paragraph = wrapper.querySelector('p') as HTMLElement;
                expect(paragraph.getAttribute('title')).toBe('t');

                DNA.render(<p />, wrapper);
                // the property used to be written the value it no longer has, and a property that
                // holds a string showed it: `title="undefined"`
                expect(paragraph.getAttribute('title')).toBeNull();
                expect(paragraph.title).toBe('');
                expect(paragraph.hidden).toBe(false);
            });

            it('should clear the live value of a form field the template stops declaring', () => {
                DNA.render(<input value="x" />, wrapper);
                const input = wrapper.querySelector('input') as HTMLInputElement;
                expect(input.value).toBe('x');

                DNA.render(<input />, wrapper);
                // the field holds what the user sees, and `"undefined"` is not it
                expect(input.value).toBe('');
                expect(input.getAttribute('value')).toBeNull();
            });

            it('should keep writing an enumerated attribute the template declares false', () => {
                DNA.render(
                    <img
                        src=""
                        alt=""
                        draggable={false}
                    />,
                    wrapper
                );
                const image = wrapper.querySelector('img') as HTMLImageElement;
                // `false` is one of the values `draggable` takes: taking the attribute away would
                // leave `auto`, which an image reads as draggable
                expect(image.getAttribute('draggable')).toBe('false');
                expect(image.draggable).toBe(false);
            });

            it('should convert observed attributes', () => {
                @DNA.customElement('test-render-3')
                class TestElement extends DNA.Component {
                    @DNA.property({
                        type: Number,
                    })
                    number?: number;
                }

                const element = DNA.render(<test-render-3 number={2} />, wrapper) as TestElement;
                expect(element.number).toBe(2);
            });

            it('should assign properties and attributes to component', () => {
                @DNA.customElement('test-render-4')
                class TestElement extends DNA.Component {
                    @DNA.property({
                        type: Number,
                    })
                    number?: number;

                    @DNA.property({
                        type: String,
                        attribute: 'camel-case',
                    })
                    camelCase?: string;

                    declare string?: string;
                    declare object?: object;
                }

                const element = DNA.render(
                    <test-render-4
                        number={2}
                        camelCase="test"
                        string="2"
                        object={{}}
                        data-test="3"
                    />,
                    wrapper
                ) as TestElement;
                expect(element.number).toBe(2);
                expect(element.string).toBeUndefined();
                expect(element.camelCase).toBe('test');
                expect(element.getAttribute('camelCase')).toBeNull();
                expect(element.getAttribute('camel-case')).toBe('test');
                expect(element.getAttribute('string')).toBe('2');
                expect(element.object).toBeTypeOf('object');
                expect(element.getAttribute('object')).toBeNull();
                // @ts-expect-error We are testing if the property has not been set
                expect(element['data-test']).toBeUndefined();
                expect(element.getAttribute('data-test')).toBe('3');
                expect(element.dataset.test).toBe('3');
            });

            it('should update add and remove classes', () => {
                DNA.render(<div class="test1" />, wrapper);
                const element = wrapper.children[0];
                expect(element.getAttribute('class')).toBe('test1');
                element.classList.add('test2');
                expect(element.getAttribute('class')).toBe('test1 test2');
                DNA.render(
                    <div
                        class={{
                            test3: true,
                        }}
                    />,
                    wrapper
                );
                expect(element.getAttribute('class')).toBe('test2 test3');
                DNA.render(<div />, wrapper);
                expect(element.getAttribute('class')).toBe(null);
            });

            it('should split a class string on any whitespace when diffing it', () => {
                DNA.render(<div class={{ test1: true }} />, wrapper);
                const element = wrapper.children[0];
                DNA.render(<div class={'test2\n\ttest3  test4'} />, wrapper);
                expect(element.classList.contains('test1')).toBe(false);
                expect(element.classList.contains('test2')).toBe(true);
                expect(element.classList.contains('test3')).toBe(true);
                expect(element.classList.contains('test4')).toBe(true);
            });

            it('should use `className` as an alias of `class`', () => {
                const element = DNA.render(<div className="test1 test2" />, wrapper) as HTMLDivElement;
                expect(element.getAttribute('class')).toBe('test1 test2');
                expect(element.hasAttribute('classname')).toBe(false);

                DNA.render(<div className={{ test2: false, test3: true }} />, wrapper);
                expect(element.classList.contains('test1')).toBe(false);
                expect(element.classList.contains('test2')).toBe(false);
                expect(element.classList.contains('test3')).toBe(true);

                DNA.render(<div className="test4" />, wrapper);
                expect(element.classList.contains('test3')).toBe(false);
                expect(element.classList.contains('test4')).toBe(true);

                DNA.render(<div />, wrapper);
                expect(element.hasAttribute('class')).toBe(false);
            });

            it('should keep the classes added outside the template when using `className`', () => {
                const element = DNA.render(<div className={{ test1: true }} />, wrapper) as HTMLDivElement;
                element.classList.add('external');
                DNA.render(<div className={{ test2: true }} />, wrapper);
                expect(element.classList.contains('test1')).toBe(false);
                expect(element.classList.contains('test2')).toBe(true);
                expect(element.classList.contains('external')).toBe(true);
            });

            it('should switch between `class` and `className`', () => {
                const element = DNA.render(<div class="test1" />, wrapper) as HTMLDivElement;
                DNA.render(<div className="test2" />, wrapper);
                expect(element.getAttribute('class')).toBe('test2');
                DNA.render(<div class="test3" />, wrapper);
                expect(element.getAttribute('class')).toBe('test3');
                DNA.render(<div className={undefined} />, wrapper);
                expect(element.hasAttribute('class')).toBe(false);
            });

            it('should merge `class` and `className` when both are declared', () => {
                const element = DNA.render(
                    <div
                        class="test1"
                        className="test2"
                    />,
                    wrapper
                ) as HTMLDivElement;
                expect(element.classList.contains('test1')).toBe(true);
                expect(element.classList.contains('test2')).toBe(true);

                DNA.render(
                    <div
                        class={{ test1: false, test3: true }}
                        className="test1 test4"
                    />,
                    wrapper
                );
                expect(element.classList.contains('test1')).toBe(false);
                expect(element.classList.contains('test2')).toBe(false);
                expect(element.classList.contains('test3')).toBe(true);
                expect(element.classList.contains('test4')).toBe(true);

                DNA.render(<div className="test4" />, wrapper);
                expect(element.getAttribute('class')).toBe('test4');
            });

            it('should use `className` with the `html` helper and the `h` helper', () => {
                const first = DNA.render(DNA.html`<div className="test1" />`, wrapper) as HTMLDivElement;
                expect(first.getAttribute('class')).toBe('test1');
                const second = DNA.render(DNA.h('div', { className: { test2: true } }), wrapper) as HTMLDivElement;
                expect(second.getAttribute('class')).toBe('test2');
            });

            it('should set `className` on an svg', () => {
                expect(() => DNA.render(<svg className="first" />, wrapper)).not.throw();
                const svg = wrapper.querySelector('svg') as SVGSVGElement;
                expect(svg.getAttribute('class')).toBe('first');
                DNA.render(<svg className={{ second: true }} />, wrapper);
                expect(svg.getAttribute('class')).toBe('second');
            });

            it('should not rename `className` passed to a function component', () => {
                const received: unknown[] = [];
                const Comp = (props: { className?: string }) => {
                    received.push(props.className);
                    return <div className={props.className} />;
                };
                DNA.render(<Comp className="test" />, wrapper);
                expect(received).toEqual(['test']);
                expect(wrapper.querySelector('div')?.getAttribute('class')).toBe('test');
            });

            it('should update add and remove styles', () => {
                const element = DNA.render(<div style="color: red;" />, wrapper) as HTMLDivElement;
                element.style.fontFamily = 'sans-serif';
                expect(['rgb(255, 0, 0)', 'red']).toContain(window.getComputedStyle(element).color);
                expect(['sans-serif']).toContain(window.getComputedStyle(element).fontFamily);
                DNA.render(<div style={{ backgroundColor: 'blue' }} />, wrapper);
                expect(['rgb(0, 0, 0)', '']).toContain(window.getComputedStyle(element).color);
                expect(['rgb(0, 0, 255)', 'blue']).toContain(window.getComputedStyle(element).backgroundColor);
                expect(['sans-serif']).toContain(window.getComputedStyle(element).fontFamily);
                DNA.render(<div style="font-weight: bold;" />, wrapper);
                expect(['rgb(0, 0, 0)', '']).toContain(window.getComputedStyle(element).color);
                expect(['rgba(0, 0, 0, 0)', '', 'transparent']).toContain(
                    window.getComputedStyle(element).backgroundColor
                );
                expect(['700', 'bold']).toContain(window.getComputedStyle(element).fontWeight);
                expect(['sans-serif']).toContain(window.getComputedStyle(element).fontFamily);
                DNA.render(<div />, wrapper);
                expect(['rgb(0, 0, 0)', '']).toContain(window.getComputedStyle(element).color);
            });

            it('should remove the classes of the previous render when switching notation', () => {
                const element = DNA.render(<div class="test1" />, wrapper) as HTMLDivElement;
                expect(element.getAttribute('class')).toBe('test1');
                DNA.render(
                    <div
                        class={{
                            test2: true,
                        }}
                    />,
                    wrapper
                );
                expect(element.getAttribute('class')).toBe('test2');
            });

            it('should set the style attribute of the elements without a style declaration', () => {
                const element = DNA.render(
                    DNA.h('unknown', { xmlns: 'http://example.com/unknown', style: 'color: red' }),
                    wrapper
                ) as Element;
                expect(element.namespaceURI).toBe('http://example.com/unknown');
                expect(element.getAttribute('style')).toBe('color: red');
            });

            it('should remove the styles of the previous render when switching notation', () => {
                const element = DNA.render(<div style="color: red;" />, wrapper) as HTMLDivElement;
                expect(['rgb(255, 0, 0)', 'red']).toContain(window.getComputedStyle(element).color);
                DNA.render(
                    <div
                        style={{
                            backgroundColor: 'blue',
                        }}
                    />,
                    wrapper
                );
                expect(['rgb(0, 0, 255)', 'blue']).toContain(window.getComputedStyle(element).backgroundColor);
                expect(['rgb(0, 0, 0)', '']).toContain(window.getComputedStyle(element).color);
            });

            it('should preserve the case of a custom property', () => {
                const element = DNA.render(
                    <div
                        style={{
                            '--fooBar': 'red',
                        }}
                    />,
                    wrapper
                ) as HTMLDivElement;
                expect(element.style.getPropertyValue('--fooBar')).toBe('red');
                expect(element.style.getPropertyValue('--foo-bar')).toBe('');
                DNA.render(<div style={{}} />, wrapper);
                expect(element.style.getPropertyValue('--fooBar')).toBe('');
            });

            it('should handle repeated whitespace in a class list', () => {
                const element = DNA.render(<div class="test1  test2" />, wrapper) as HTMLDivElement;
                element.classList.add('test3');
                DNA.render(
                    <div
                        class={{
                            test4: true,
                        }}
                    />,
                    wrapper
                );
                expect(element.getAttribute('class')).toBe('test3 test4');
            });

            it('should render svgs', () => {
                DNA.render(
                    <div>
                        <svg aria-hidden="true">
                            <g>
                                <rect
                                    width="100"
                                    height="100"
                                />
                                <foreignObject>
                                    <body xmlns="http://www.w3.org/1999/xhtml">
                                        <p>Test</p>
                                    </body>
                                </foreignObject>
                            </g>
                        </svg>
                    </div>,
                    wrapper
                );
                const div = wrapper.querySelector('div') as HTMLDivElement;
                const svg = wrapper.querySelector('svg') as SVGSVGElement;
                const g = wrapper.querySelector('g') as SVGGElement;
                const rect = wrapper.querySelector('rect') as SVGRectElement;
                const foreign = wrapper.querySelector('foreignObject') as SVGForeignObjectElement;
                const body = wrapper.querySelector('body') as HTMLBodyElement;
                const p = wrapper.querySelector('p') as HTMLParagraphElement;
                expect(div.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
                expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg');
                expect(g.namespaceURI).toBe('http://www.w3.org/2000/svg');
                expect(rect.namespaceURI).toBe('http://www.w3.org/2000/svg');
                expect(foreign.namespaceURI).toBe('http://www.w3.org/2000/svg');
                expect(body.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
                expect(p.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
            });

            it('should render plain objects', () => {
                const obj = {
                    toString() {
                        return 'Test';
                    },
                };
                DNA.render(<div>{obj}</div>, wrapper);
                const element = wrapper.children[0];
                expect(element.childNodes).toHaveLength(1);
                expect(element).toHaveProperty('textContent', 'Test');
            });

            it('should not set svgs properties', () => {
                const svg = DNA.render(
                    <svg aria-hidden="true">
                        <line
                            x1="0"
                            y1="100"
                            x2="100"
                            y2="200"
                        />
                    </svg>,
                    wrapper
                ) as SVGSVGElement;
                const line = svg.querySelector('line') as SVGLineElement;
                expect(line.getAttribute('x1')).toBe('0');
                expect(line.getAttribute('y1')).toBe('100');
                expect(line.getAttribute('x2')).toBe('100');
                expect(line.getAttribute('y2')).toBe('200');
            });

            it('should set the class of an svg', () => {
                // outside the HTML namespace `className` is a read-only `SVGAnimatedString`:
                // writing the class through the property throws, and reading it back never
                // matches the string the previous render applied
                expect(() =>
                    DNA.render(
                        <svg
                            aria-hidden="true"
                            class="first">
                            <rect class="child" />
                        </svg>,
                        wrapper
                    )
                ).not.throw();

                const svg = wrapper.querySelector('svg') as SVGSVGElement;
                const rect = svg.querySelector('rect') as SVGRectElement;
                expect(svg.getAttribute('class')).toBe('first');
                expect(rect.getAttribute('class')).toBe('child');

                DNA.render(
                    <svg
                        aria-hidden="true"
                        class="second"
                    />,
                    wrapper
                );
                expect(svg.getAttribute('class')).toBe('second');

                DNA.render(
                    <svg
                        aria-hidden="true"
                        class={{ third: true, second: false }}
                    />,
                    wrapper
                );
                expect(svg.getAttribute('class')).toBe('third');

                DNA.render(<svg aria-hidden="true" />, wrapper);
                expect(svg.hasAttribute('class')).toBe(false);
            });

            it('should preserve a class an svg was given outside the template', () => {
                DNA.render(
                    <svg
                        aria-hidden="true"
                        class="from-template"
                    />,
                    wrapper
                );
                const svg = wrapper.querySelector('svg') as SVGSVGElement;

                svg.classList.add('from-elsewhere');
                DNA.render(
                    <svg
                        aria-hidden="true"
                        class="from-template updated"
                    />,
                    wrapper
                );

                // the renderer is no longer the only writer, so it diffs instead of overwriting
                expect(svg.classList.contains('from-elsewhere')).toBe(true);
                expect(svg.classList.contains('updated')).toBe(true);
            });

            it('should not empty nodes when no slotted children has been passed', () => {
                DNA.render(<div />, wrapper);
                const element = wrapper.children[0];
                expect(element.childNodes).toHaveLength(0);
                element.appendChild(document.createElement('span'));
                expect(element.childNodes).toHaveLength(1);
                DNA.render(<div />, wrapper);
                expect(element.childNodes).toHaveLength(1);
            });

            it('should not reuse slotted children', () => {
                @DNA.customElement('test-render-5')
                class TestElement extends DNA.Component {
                    @DNA.property({
                        type: Boolean,
                    })
                    more = false;

                    render() {
                        return (
                            <>
                                <div class="child1" />
                                <div class="child2" />
                                {this.more && <div class="child3" />}
                                <slot />
                            </>
                        );
                    }
                }

                const element = DNA.render(
                    <test-render-5>
                        <div />
                    </test-render-5>,
                    wrapper
                ) as TestElement;
                expect(element.childNodes).toHaveLength(3);
                const [slotted] = element.childNodesBySlot();
                const [div1, div2, div3] = Array.from(element.childNodes);
                DNA.render(
                    <test-render-5 more>
                        <div />
                    </test-render-5>,
                    wrapper
                );
                expect(element.childNodes).toHaveLength(4);
                const [slotted2] = element.childNodesBySlot();
                const [div4, div5, div6, div7] = Array.from(element.childNodes);
                expect(slotted).toBe(slotted2);
                expect(div1).toBe(div4);
                expect(div2).toBe(div5);
                expect(div3).toBe(div7);
                expect(div4).toHaveProperty('className', 'child1');
                expect(div5).toHaveProperty('className', 'child2');
                expect(div6).toHaveProperty('className', 'child3');
                expect(div7).toHaveProperty('className', '');
            });

            it('should not reuse slotted text', () => {
                @DNA.customElement('test-render-6')
                class TestElement extends DNA.Component {
                    @DNA.property({
                        type: Boolean,
                    })
                    showPrefix = false;

                    render() {
                        return (
                            <>
                                {this.showPrefix && 'Prefix:'}
                                <slot />
                            </>
                        );
                    }
                }

                const element = DNA.render(<test-render-6>Text</test-render-6>, wrapper) as TestElement;
                expect(element.childNodes).toHaveLength(1);
                const [slotted] = element.childNodesBySlot();
                const [textNode] = Array.from(element.childNodes);
                DNA.render(<test-render-6 showPrefix>Text</test-render-6>, wrapper);
                expect(element.childNodes).toHaveLength(2);
                const [prefixNode, newTextNode] = Array.from(element.childNodes);
                expect(slotted).toBe(element.childNodesBySlot()[0]);
                expect(textNode).toBe(newTextNode);
                expect(prefixNode).toHaveProperty('textContent', 'Prefix:');
                expect(newTextNode).toHaveProperty('textContent', 'Text');
                DNA.render(<test-render-6 showPrefix={false}>Text</test-render-6>, wrapper);
                expect(element.childNodes).toHaveLength(1);
            });

            it('should handle emptied slot nodes', () => {
                @DNA.customElement('test-render-7')
                class TestElement extends DNA.Component {
                    @DNA.property({
                        type: Boolean,
                    })
                    showSlotted = true;

                    render() {
                        if (this.showSlotted) {
                            return (
                                <div>
                                    <slot />
                                </div>
                            );
                        }
                        return <div />;
                    }
                }

                const element = DNA.render(<test-render-7>Text</test-render-7>, wrapper) as TestElement;
                const div = element.childNodes[0];
                expect(element.childNodesBySlot()).toHaveLength(1);
                expect(div.childNodes).toHaveLength(1);
                DNA.render(<test-render-7 showSlotted={false}>Text</test-render-7>, wrapper);
                expect(element.childNodesBySlot()).toHaveLength(1);
                expect(div.childNodes).toHaveLength(0);
            });

            it('should return a shallow clone of child list', () => {
                const list = DNA.render(
                    <>
                        <div />
                        <div />
                        <div />
                    </>,
                    wrapper
                );
                expect(list).toHaveLength(3);
                const newList = DNA.render(
                    <>
                        <div />
                        <div />
                    </>,
                    wrapper
                );
                expect(newList).toHaveLength(2);
                expect(list).toHaveLength(3);
            });

            it('should not replace contents when initializing parent and child components', () => {
                const Parent = DNA.define(
                    'test-render-8',
                    class extends DNA.Component {
                        render() {
                            return this.childNodesBySlot()
                                .filter((elem) => !!(elem as HTMLElement).tagName)
                                .map((elem) => (
                                    <div
                                        data-test="test"
                                        ref={elem as HTMLElement}
                                    />
                                ));
                        }
                    }
                );
                const Child = DNA.define(
                    'test-render-9',
                    class extends DNA.Component {
                        render() {
                            return <slot />;
                        }
                    }
                );

                const parent = new Parent();
                const child = new Child();
                child.appendChild(document.createTextNode('Hello'));
                parent.insertBefore(child, null);
                wrapper.appendChild(parent);
                expect(child).toHaveProperty('textContent', 'Hello');
                expect(child.dataset).toHaveProperty('test', 'test');
            });

            it('should resuse refs context', () => {
                @DNA.customElement('test-render-10')
                class TestElement extends DNA.Component {
                    @DNA.property({
                        type: Boolean,
                    })
                    showList = true;

                    @DNA.property({
                        type: Array,
                    })
                    items: string[] = [];

                    list = this.ownerDocument.createElement('ul');

                    render() {
                        if (this.showList) {
                            return (
                                <ul ref={this.list}>
                                    {this.items.map((item) => (
                                        <li>{item}</li>
                                    ))}
                                </ul>
                            );
                        }
                    }
                }

                const element = new TestElement();
                element.items = ['one', 'two', 'three'];
                wrapper.appendChild(element);
                expect(element.list.childNodes).toHaveLength(3);
                expect(element.list.childNodes[0]).toHaveProperty('textContent', 'one');
                expect(element.list.childNodes[1]).toHaveProperty('textContent', 'two');
                expect(element.list.childNodes[2]).toHaveProperty('textContent', 'three');
                element.showList = false;
                element.items = ['four', 'five'];
                expect(element.list.isConnected).toBe(false);
                element.showList = true;
                expect(element.list.childNodes).toHaveLength(2);
                expect(element.list.childNodes[0]).toHaveProperty('textContent', 'four');
                expect(element.list.childNodes[1]).toHaveProperty('textContent', 'five');
            });

            it('should clean up render state when removed', () => {
                @DNA.customElement('test-render-11')
                class TestElement extends DNA.Component {
                    @DNA.property({
                        type: Boolean,
                    })
                    showList = true;

                    @DNA.property({
                        type: Array,
                    })
                    items: string[] = [];

                    list = this.ownerDocument.createElement('ul');

                    render() {
                        if (this.showList) {
                            return (
                                <div class="wrapper">
                                    <ul ref={this.list}>
                                        {this.items.map((item) => (
                                            <li>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            );
                        }
                    }
                }

                const element = new TestElement();
                element.items = ['one', 'two', 'three'];
                wrapper.appendChild(element);
                expect(element.list.childNodes).toHaveLength(3);
                wrapper.removeChild(element);
                expect(element.list.childNodes).toHaveLength(0);
                wrapper.appendChild(element);
                expect(element.list.childNodes).toHaveLength(3);
            });

            it('should set is attribute if not custom element', () => {
                @DNA.customElement('test-render-13', {
                    extends: 'div',
                })
                class TestElement extends DNA.HTML.Div {}

                DNA.render(
                    <>
                        {/* @ts-ignore */}
                        <div is="test-render-13" />
                        {/* @ts-ignore */}
                        <div is="unknown-element" />
                    </>,
                    wrapper
                );
                expect(wrapper.childNodes).toHaveLength(2);
                const [testElement, unknownElement] = Array.from(wrapper.childNodes) as HTMLElement[];
                expect(testElement).toHaveProperty('tagName', 'DIV');
                expect(testElement).toHaveProperty('is', 'test-render-13');
                expect(testElement).toBeInstanceOf(TestElement);
                expect(unknownElement).toHaveProperty('tagName', 'DIV');
                expect(unknownElement).not.toHaveProperty('is');
                expect(unknownElement.getAttribute('is')).toBe('unknown-element');
            });

            it('should correctly handle not initialized realms (CE polyfill)', () => {
                @DNA.customElement('test-render-16', {
                    extends: 'div',
                })
                class TestElement extends DNA.HTML.Div {}

                const Template = (toggle: boolean) => (
                    <div is="test-render-16">{toggle ? <span>Test2</span> : 'Test'}</div>
                );
                const element = DNA.render(Template(false), wrapper) as TestElement;
                expect(element).toHaveProperty('tagName', 'DIV');
                expect(element).toHaveProperty('is', 'test-render-16');
                expect(element).toBeInstanceOf(TestElement);
                expect(element.slotChildNodes).toHaveLength(1);
                expect(element.slotChildNodes[0]).toBeInstanceOf(Text);
                expect(element).toHaveProperty('textContent', 'Test');
                DNA.render(Template(true), wrapper) as TestElement;
                expect(element.slotChildNodes).toHaveLength(1);
                expect(element.slotChildNodes[0]).toBeInstanceOf(HTMLSpanElement);
                expect(element).toHaveProperty('textContent', 'Test2');
            });
        });

        describe('directives', () => {
            it('should render parsed HTML', () => {
                const Template = ({ html }: { html: string }) => <div>{DNA.$parse(html)}</div>;
                DNA.render(<Template html="<span>Test</span>" />, wrapper);
                const div = wrapper.childNodes[1];
                expect(div.childNodes).toHaveLength(2);
                const span = div.childNodes[1] as HTMLSpanElement;
                expect(span).toHaveProperty('tagName', 'SPAN');
                expect(span).toHaveProperty('textContent', 'Test');
                DNA.render(<Template html="<span>Test</span>" />, wrapper);
                expect(div.childNodes[1]).toBe(span);
            });

            it('should await promises', async () => {
                const Template = ({ promise }: { promise: Promise<string> }) => <div>{DNA.$await(promise)}</div>;
                let resolver: ((value: string) => void) | undefined;
                const promise = new Promise<string>((resolve) => {
                    resolver = resolve;
                });
                DNA.render(<Template promise={promise} />, wrapper);
                const div = wrapper.childNodes[1];
                expect(div.childNodes).toHaveLength(1);
                expect(div.textContent).toBe('');
                resolver?.('Test');
                await vi.waitFor(() => {
                    expect(div.childNodes).toHaveLength(2);
                    expect(div).toHaveProperty('textContent', 'Test');
                });
            });

            it('should handle rejected promises', async () => {
                const Template = ({ promise }: { promise: Promise<string> }) => <div>{DNA.$await(promise)}</div>;
                let rejecter: ((value: Error) => void) | undefined;
                const promise = new Promise<string>((resolve, reject) => {
                    rejecter = reject;
                });
                DNA.render(<Template promise={promise} />, wrapper);
                const div = wrapper.childNodes[1];
                expect(div.childNodes).toHaveLength(1);
                expect(div.textContent).toBe('');
                rejecter?.(new Error('Test'));
                await vi.waitFor(() => {
                    expect(div.childNodes).toHaveLength(2);
                    expect(div).toHaveProperty('textContent', 'Error: Test');
                });
            });

            it('should show placeholder until promise is resolved', async () => {
                const Template = ({ promise }: { promise: Promise<string> }) => (
                    <div>{DNA.$until(promise, 'Loading...')}</div>
                );
                let resolver: ((value: string) => void) | undefined;
                const promise = new Promise<string>((resolve) => {
                    resolver = resolve;
                });
                DNA.render(<Template promise={promise} />, wrapper);
                const div = wrapper.childNodes[1];
                expect(div.childNodes).toHaveLength(2);
                expect(div.childNodes[1]).toHaveProperty('textContent', 'Loading...');
                resolver?.('Test');
                await vi.waitFor(() => {
                    expect(div.childNodes).toHaveLength(1);
                    expect(div).toHaveProperty('textContent', '');
                });
            });

            it('should show placeholder until promise is rejected', async () => {
                const Template = ({ promise }: { promise: Promise<string> }) => (
                    <div>{DNA.$until(promise, 'Loading...')}</div>
                );
                let rejecter: ((value: Error) => void) | undefined;
                const promise = new Promise<string>((resolve, reject) => {
                    rejecter = reject;
                });
                DNA.render(<Template promise={promise} />, wrapper);
                const div = wrapper.childNodes[1];
                expect(div.childNodes).toHaveLength(2);
                expect(div.childNodes[1]).toHaveProperty('textContent', 'Loading...');
                rejecter?.(new Error('Test'));
                await vi.waitFor(() => {
                    expect(div.childNodes).toHaveLength(1);
                    expect(div).toHaveProperty('textContent', '');
                });
            });
        });

        describe('hooks', () => {
            it('should be reachable by importing them', () => {
                const effects: string[] = [];
                const Counter: DNA.FunctionComponent = () => {
                    // no second argument: the hooks find the fragment that is rendering
                    const [count, setCount] = DNA.useState(0);
                    const doubled = DNA.useMemo(() => count * 2, [count]);
                    const seen = DNA.useRef(0);
                    seen.current = count;
                    DNA.useEffect(() => {
                        effects.push(`ran:${count}`);
                    }, [count]);

                    return (
                        <button
                            type="button"
                            id={DNA.useId('counter')}
                            onclick={() => setCount(count + 1)}>
                            {count}/{doubled}
                        </button>
                    );
                };

                DNA.render(<Counter />, wrapper);
                const button = wrapper.querySelector('button') as HTMLButtonElement;
                expect(wrapper.textContent).toBe('0/0');
                expect(button.id).not.toBe('');

                button.click();
                expect(wrapper.textContent).toBe('1/2');
                expect(effects).toEqual(['ran:0', 'ran:1']);
                // the same fragment, so the same identifier
                expect(wrapper.querySelector('button')?.id).toBe(button.id);
            });

            it('should hand every function component the same hooks object', () => {
                const received: unknown[] = [];
                const Test: DNA.FunctionComponent = (props, hooks) => {
                    received.push(hooks);

                    return <i />;
                };

                DNA.render([<Test />, <Test />, <Test />], wrapper);

                // one object for the whole page rather than one per fragment
                expect(received).toHaveLength(3);
                expect(new Set(received).size).toBe(1);
            });

            it('should refuse a hook called outside a render', () => {
                expect(() => DNA.useState(0)).toThrow(
                    '`useState` can only be called while a function component renders'
                );
                expect(() => DNA.useRenderContext()).toThrow(
                    '`useRenderContext` can only be called while a function component renders'
                );
            });

            it('should keep the hooks of a fragment rendering inside another one', () => {
                const Inner: DNA.FunctionComponent = () => {
                    const [value] = DNA.useState('inner');

                    return <b>{value}</b>;
                };
                const Outer: DNA.FunctionComponent = () => {
                    const [value] = DNA.useState('outer');

                    return (
                        <span>
                            {value}
                            <Inner />
                        </span>
                    );
                };

                DNA.render(<Outer />, wrapper);
                expect(wrapper.textContent).toBe('outerinner');
            });

            it('should re-render on state change', () => {
                const render = vi.fn();
                const Test: DNA.FunctionComponent = (props, { useState }) => {
                    const [count, setCount] = useState(0);
                    render();

                    return (
                        <button
                            type="button"
                            onclick={() => {
                                setCount(count + 1);
                            }}>
                            {count}
                        </button>
                    );
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0] as HTMLButtonElement;
                expect(button).toHaveProperty('textContent', '0');
                expect(render).toHaveBeenCalled();
                expect(render).toHaveBeenCalledOnce();

                button.click();
                expect(wrapper).toHaveProperty('textContent', '1');
                expect(render).toHaveBeenCalled();
                expect(render).toHaveBeenCalledTimes(2);

                DNA.render(<Test />, wrapper);
                expect(button).toHaveProperty('textContent', '1');
            });

            it('should update state using a function', () => {
                const Test: DNA.FunctionComponent = (props, { useState }) => {
                    const [count, setCount] = useState(0);

                    return (
                        <button
                            type="button"
                            onclick={() => {
                                setCount((current) => current + 1);
                                setCount((current) => current + 1);
                            }}>
                            {count}
                        </button>
                    );
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0] as HTMLButtonElement;
                expect(button).toHaveProperty('textContent', '0');

                button.click();
                expect(wrapper).toHaveProperty('textContent', '2');
            });

            it('should keep a mutable reference across renders', () => {
                const Test: DNA.FunctionComponent = (props, { useState, useRef }) => {
                    const [count, setCount] = useState(0);
                    const renders = useRef(0);
                    renders.current++;

                    return (
                        <button
                            type="button"
                            onclick={() => {
                                setCount(count + 1);
                            }}>
                            {`${count}:${renders.current}`}
                        </button>
                    );
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0] as HTMLButtonElement;
                expect(button).toHaveProperty('textContent', '0:1');

                button.click();
                expect(wrapper).toHaveProperty('textContent', '1:2');
            });

            it('should memo a callback', () => {
                let dep = 1;
                const callbacks: (() => number)[] = [];
                const Test: DNA.FunctionComponent = (props, { useCallback }) => {
                    callbacks.push(useCallback(() => dep, [dep]));

                    return <button type="button">{dep}</button>;
                };

                DNA.render(<Test />, wrapper);
                DNA.render(<Test />, wrapper);
                expect(callbacks).toHaveLength(2);
                expect(callbacks[1]).toBe(callbacks[0]);

                dep = 2;
                DNA.render(<Test />, wrapper);
                expect(callbacks).toHaveLength(3);
                expect(callbacks[2]).not.toBe(callbacks[0]);
                expect(callbacks[2]()).toBe(2);
            });

            it('should memo calculated value', () => {
                const factory = vi.fn(() => 1);
                const Test: DNA.FunctionComponent = (props, { useMemo }) => {
                    const value = useMemo(factory);

                    return <button type="button">{value}</button>;
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0];
                expect(button).toHaveProperty('textContent', '1');
                expect(factory).toHaveBeenCalled();
                expect(factory).toHaveBeenCalledOnce();

                DNA.render(<Test />, wrapper);
                expect(wrapper).toHaveProperty('textContent', '1');
                expect(factory).toHaveBeenCalledOnce();
            });

            it('should memo calculated value with deps', () => {
                let dep = 1;
                const factory = vi.fn(() => dep);
                const Test: DNA.FunctionComponent = (props, { useMemo }) => {
                    const value = useMemo(factory, [dep]);

                    return <button type="button">{value}</button>;
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0];
                expect(button).toHaveProperty('textContent', '1');
                expect(factory).toHaveBeenCalled();
                expect(factory).toHaveBeenCalledOnce();

                dep = 2;
                DNA.render(<Test />, wrapper);
                expect(wrapper).toHaveProperty('textContent', '2');
                expect(factory).toHaveBeenCalledTimes(2);
            });

            it('should memo a created element', () => {
                const Test: DNA.FunctionComponent = (props, { useElement }) => {
                    const element = useElement('canvas');
                    element.setAttribute('data-count', `${+(element.getAttribute('data-count') ?? 0) + 1}`);

                    return element;
                };

                DNA.render(<Test />, wrapper);
                const canvas = wrapper.children[0];
                expect(canvas).toBeInstanceOf(HTMLCanvasElement);
                expect(canvas).toHaveProperty('dataset.count', '1');

                DNA.render(<Test />, wrapper);
                expect(wrapper.children[0]).toBe(canvas);
                expect(canvas).toHaveProperty('dataset.count', '2');
            });

            it('should re-create an element when tag name changes', () => {
                let tagName = 'canvas';
                const Test: DNA.FunctionComponent = (props, { useElement }) => useElement(tagName);

                DNA.render(<Test />, wrapper);
                const canvas = wrapper.children[0];
                expect(canvas).toBeInstanceOf(HTMLCanvasElement);

                tagName = 'video';
                DNA.render(<Test />, wrapper);
                expect(wrapper.children[0]).not.toBe(canvas);
                expect(wrapper.children[0]).toBeInstanceOf(HTMLVideoElement);
            });

            it('should run an effect on render', () => {
                const effect = vi.fn(() => wrapper.querySelector('button'));
                const Test: DNA.FunctionComponent = (props, { useEffect }) => {
                    useEffect(() => {
                        effect();
                    });

                    return <button type="button">Click me</button>;
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0];
                DNA.render(<Test />, wrapper);

                expect(effect).toHaveBeenCalled();
                expect(effect).toHaveBeenCalledOnce();
                expect(effect).toHaveReturnedWith(button);
            });

            it('should re-run an effect on render if dependency change', () => {
                const effect = vi.fn(() => wrapper.querySelector('button'));
                const Test: DNA.FunctionComponent<{
                    dep: number;
                }> = ({ dep }, { useEffect }) => {
                    useEffect(() => {
                        effect();
                    }, [dep]);

                    return <button type="button">Click me</button>;
                };

                DNA.render(<Test dep={1} />, wrapper);
                DNA.render(<Test dep={1} />, wrapper);
                DNA.render(<Test dep={2} />, wrapper);
                DNA.render(<Test dep={2} />, wrapper);

                expect(effect).toHaveBeenCalled();
                expect(effect).toHaveBeenCalledTimes(2);
            });

            it('should re-run an effect on on fragment re-render', () => {
                const effect = vi.fn();
                const Test: DNA.FunctionComponent = (props, { useState, useEffect }) => {
                    const [dep, setDep] = useState(1);
                    useEffect(() => {
                        effect();
                    }, [dep]);

                    return (
                        <button
                            type="button"
                            onclick={() => {
                                setDep(dep + 1);
                            }}>
                            Click me
                        </button>
                    );
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0] as HTMLButtonElement;
                button.click();

                expect(effect).toHaveBeenCalled();
                expect(effect).toHaveBeenCalledTimes(2);
            });

            it('should run an effect once when it renders its own fragment again', () => {
                const runs: string[] = [];
                const Test: DNA.FunctionComponent = (props, { useState, useEffect }) => {
                    const [count, setCount] = useState(0);
                    useEffect(() => {
                        runs.push(`first:${count}`);
                        if (count === 0) {
                            setCount(1);
                        }
                    }, [count]);
                    useEffect(() => {
                        runs.push(`second:${count}`);
                    }, [count]);

                    return <span>{count}</span>;
                };

                DNA.render(<Test />, wrapper);

                // the first effect renders the fragment again, and that render runs its own
                // effects right away: the ones of this pass are picked up again afterwards,
                // where they left off, and never a second time
                expect(runs).toEqual(['first:0', 'first:1', 'second:1', 'second:0']);
                expect(wrapper.textContent).toBe('1');
            });

            it('should keep the hooks aligned when the fragment renders again while it is rendering', () => {
                const factory = vi.fn(() => 'id');
                const Test: DNA.FunctionComponent = (props, { useState, useMemo }) => {
                    const [ready, setReady] = useState(false);
                    if (!ready) {
                        setReady(true);
                    }
                    const id = useMemo(factory, []);

                    return <span>{`${ready}:${id}`}</span>;
                };

                DNA.render(<Test />, wrapper);

                // the render started by the setter walked the very same hooks: the ones that
                // come after it must still find the state of this pass, and not a slot of
                // their own past the end of it
                expect(factory).toHaveBeenCalledOnce();

                DNA.render(<Test />, wrapper);
                expect(factory).toHaveBeenCalledOnce();
                expect(wrapper.textContent).toBe('true:id');
            });

            it('should hand the same hooks to every render of a fragment', () => {
                const received: unknown[] = [];
                const Test: DNA.FunctionComponent = (props, hooks) => {
                    received.push(hooks);

                    return <span>Test</span>;
                };

                DNA.render(<Test />, wrapper);
                DNA.render(<Test />, wrapper);

                expect(received).toHaveLength(2);
                expect(received[0]).toBe(received[1]);
            });

            it('should keep the identity of a state setter across renders', () => {
                const setters: unknown[] = [];
                const values: number[] = [];
                const Test: DNA.FunctionComponent = (props, { useState }) => {
                    const [count, setCount] = useState(0);
                    setters.push(setCount);
                    values.push(count);

                    return (
                        <button
                            type="button"
                            onclick={() => setCount(count + 1)}>
                            {count}
                        </button>
                    );
                };

                DNA.render(<Test />, wrapper);
                (wrapper.children[0] as HTMLButtonElement).click();

                expect(values).toEqual([0, 1]);
                expect(setters).toHaveLength(2);
                expect(setters[0]).toBe(setters[1]);
            });

            it('should report from a state setter whether the value changed', () => {
                const results: boolean[] = [];
                const Test: DNA.FunctionComponent = (props, { useState }) => {
                    const [count, setCount] = useState(0);

                    return (
                        <button
                            type="button"
                            onclick={() => {
                                results.push(setCount(count));
                                results.push(setCount(count + 1));
                            }}>
                            {count}
                        </button>
                    );
                };

                DNA.render(<Test />, wrapper);
                (wrapper.children[0] as HTMLButtonElement).click();

                // writing the value it already holds changes nothing and says so
                expect(results).toEqual([false, true]);
                expect(wrapper.textContent).toBe('1');
            });

            it('should not render for a state written with the update refused', () => {
                const rendered: number[] = [];
                let write: (value: number, requestUpdate?: boolean) => boolean = () => false;
                const Test: DNA.FunctionComponent = (props, { useState }) => {
                    const [count, setCount] = useState(0);
                    write = setCount;
                    rendered.push(count);

                    return <span>{count}</span>;
                };

                DNA.render(<Test />, wrapper);
                expect(rendered).toEqual([0]);

                // the value is kept, the DOM is left alone until something else renders
                expect(write(1, false)).toBe(true);
                expect(rendered).toEqual([0]);
                expect(wrapper.textContent).toBe('0');

                expect(write(2)).toBe(true);
                expect(rendered).toEqual([0, 2]);
                expect(wrapper.textContent).toBe('2');
            });

            it('should run cleanup if dep changed', () => {
                const cleanup = vi.fn();
                const Test: DNA.FunctionComponent = (props, { useState, useEffect }) => {
                    const [dep, setDep] = useState(1);
                    useEffect(() => cleanup, [dep]);

                    return (
                        <button
                            type="button"
                            onclick={() => {
                                setDep(dep + 1);
                            }}>
                            Click me
                        </button>
                    );
                };

                DNA.render(<Test />, wrapper);
                expect(cleanup).not.toHaveBeenCalled();
                const button = wrapper.children[0] as HTMLButtonElement;
                button.click();
                expect(cleanup).toHaveBeenCalled();
                expect(cleanup).toHaveBeenCalledOnce();
            });

            it('should run cleanup if node removed', () => {
                const cleanup = vi.fn();
                const Test: DNA.FunctionComponent = (props, { useEffect }) => {
                    useEffect(() => cleanup);

                    return <button type="button">Click me</button>;
                };

                DNA.render(<Test />, wrapper);
                expect(cleanup).not.toHaveBeenCalled();
                DNA.render(null, wrapper);
                expect(cleanup).toHaveBeenCalled();
                expect(cleanup).toHaveBeenCalledOnce();
            });

            it('should run cleanup if a keyed node is dropped while reordering', () => {
                const cleanups: string[] = [];
                const Test: DNA.FunctionComponent<{ name: string }> = ({ name }, { useEffect }) => {
                    useEffect(
                        () => () => {
                            cleanups.push(name);
                        },
                        []
                    );

                    return <span>{name}</span>;
                };
                const template = (names: string[]) => (
                    <div>
                        {names.map((name) => (
                            <Test
                                key={name}
                                name={name}
                            />
                        ))}
                    </div>
                );

                DNA.render(template(['a', 'b', 'c']), wrapper);
                expect(cleanups).toEqual([]);

                // "c" moves to the front and "b" is dropped: both "a" and "b" are detached
                // while reordering, so they never go through the trailing cleanup.
                // Only "b" is really gone, "a" is re-attached at another position.
                DNA.render(template(['c', 'a']), wrapper);
                expect(cleanups).toEqual(['b']);
            });

            it('should preserve the state of a keyed function component while reordering', () => {
                const Test: DNA.FunctionComponent<{ name: string }> = ({ name }, { useState }) => {
                    const [count, setCount] = useState(0);

                    return (
                        <button
                            type="button"
                            onclick={() => setCount(count + 1)}>
                            {name}:{count}
                        </button>
                    );
                };
                const template = (names: string[]) => (
                    <div>
                        {names.map((name) => (
                            <Test
                                key={name}
                                name={name}
                            />
                        ))}
                    </div>
                );

                DNA.render(template(['a', 'b']), wrapper);
                (wrapper.querySelectorAll('button')[0] as HTMLButtonElement).click();
                expect(wrapper.textContent).toBe('a:1b:0');

                DNA.render(template(['b', 'a']), wrapper);
                expect(wrapper.textContent).toBe('b:0a:1');
            });

            it('should preserve the state of a function component displaced by a keyed sibling', () => {
                const mounted: string[] = [];
                const Test: DNA.FunctionComponent = (props, { useState, useEffect }) => {
                    const [count, setCount] = useState(0);
                    useEffect(() => {
                        mounted.push('mount');
                    }, []);

                    return (
                        <button
                            type="button"
                            onclick={() => setCount(count + 1)}>
                            {count}
                        </button>
                    );
                };

                DNA.render([<Test />, <div key="a" />], wrapper);
                (wrapper.querySelector('button') as HTMLButtonElement).click();
                expect(wrapper.textContent).toBe('1');
                expect(mounted).toEqual(['mount']);

                // the keyed element moves up to the cursor, and the fragment is the one displaced:
                // exchanging the two slots would send its marker away from the nodes the function
                // rendered, and the walk would build a marker and a set of hooks of its own
                DNA.render([<div key="a" />, <Test />], wrapper);
                expect(wrapper.textContent).toBe('1');
                expect(mounted).toEqual(['mount']);
                expect(wrapper.children[0].tagName).toBe('DIV');
                expect(wrapper.children[1].tagName).toBe('BUTTON');
            });

            it('should reorder the keyed children of a function component that re-renders alone', () => {
                let setNames: (names: string[]) => void = () => undefined;
                const List: DNA.FunctionComponent<{ names: string[] }> = ({ names }, { useState }) => {
                    const [current, setCurrent] = useState(names);
                    setNames = setCurrent;

                    return current.map((name) => <li key={name}>{name}</li>);
                };

                DNA.render(
                    <ul>
                        <List names={['a', 'b', 'c']} />
                    </ul>,
                    wrapper
                );

                const list = wrapper.querySelector('ul') as HTMLUListElement;
                const [itemA, itemB, itemC] = Array.from(list.querySelectorAll('li'));
                expect(list.textContent).toBe('abc');

                // the function component patches its own fragment: the keyed items must be
                // moved around, not created again
                setNames(['c', 'a', 'b']);
                expect(list.textContent).toBe('cab');
                expect(Array.from(list.querySelectorAll('li'))).toEqual([itemC, itemA, itemB]);

                // dropping a key removes its node, the others are still the same
                setNames(['b', 'c']);
                expect(list.textContent).toBe('bc');
                expect(Array.from(list.querySelectorAll('li'))).toEqual([itemB, itemC]);

                // and a render of the whole tree finds them again as well
                DNA.render(
                    <ul>
                        <List names={['c', 'b']} />
                    </ul>,
                    wrapper
                );
                expect(list.textContent).toBe('bc');
                expect(Array.from(list.querySelectorAll('li'))).toEqual([itemB, itemC]);
            });

            it('should generate an unique id', () => {
                const Test: DNA.FunctionComponent = (props, { useId }) => {
                    const id = useId(props.suffix ?? 'test');
                    const otherId = useId('test');

                    return (
                        <>
                            <button
                                id={id}
                                type="button">
                                Click me
                            </button>
                            <button
                                id={otherId}
                                type="button">
                                Click me
                            </button>
                        </>
                    );
                };

                DNA.render(<Test />, wrapper);
                const button = wrapper.children[0] as HTMLButtonElement;
                const otherButton = wrapper.children[1] as HTMLButtonElement;
                expect(button.id).toBe('fn-test-1-1-test');
                expect(otherButton.id).toBe('fn-test-1-2-test');
                DNA.render(<Test />, wrapper);
                expect(button.id).toBe('fn-test-1-1-test');
                expect(otherButton.id).toBe('fn-test-1-2-test');
                DNA.render(<Test suffix="changed" />, wrapper);
                expect(button.id).toBe('fn-test-1-1-changed');
                expect(otherButton.id).toBe('fn-test-1-2-test');
            });
        });

        describe('not keyed', () => {
            const items = ['Alan', 'Brian', 'Carl'];
            const items2 = ['Daniel', 'Eduardo', 'Francesca', 'Gabriella'];

            it('should reuse elements', () => {
                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option value={item}>{item}</option>
                        ))}
                        <option value="other">Other</option>
                    </select>,
                    wrapper
                );
                expect(wrapper.childNodes[0]).toHaveProperty('tagName', 'SELECT');
                expect(wrapper.childNodes[0].childNodes).toHaveLength(4);

                const first = wrapper.childNodes[0].childNodes[0];
                expect(first).toHaveProperty('tagName', 'OPTION');
                expect(first).toHaveProperty('textContent', 'Alan');

                const second = wrapper.childNodes[0].childNodes[1];
                expect(second).toHaveProperty('tagName', 'OPTION');
                expect(second).toHaveProperty('textContent', 'Brian');

                const third = wrapper.childNodes[0].childNodes[2];
                expect(third).toHaveProperty('tagName', 'OPTION');
                expect(third).toHaveProperty('textContent', 'Carl');

                const otherOption = wrapper.childNodes[0].childNodes[3];
                expect(otherOption).toHaveProperty('tagName', 'OPTION');
                expect(otherOption).toHaveProperty('textContent', 'Other');

                DNA.render(
                    <select>
                        {items2.map((item) => (
                            <option value={item}>{item}</option>
                        ))}
                        <option value="other">Other</option>
                    </select>,
                    wrapper
                );

                expect(wrapper.childNodes[0]).toHaveProperty('tagName', 'SELECT');
                expect(wrapper.childNodes[0].childNodes).toHaveLength(5);

                expect(wrapper.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[0]).toHaveProperty('textContent', 'Daniel');
                expect(wrapper.childNodes[0].childNodes[0]).toBe(first);

                expect(wrapper.childNodes[0].childNodes[1]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[1]).toHaveProperty('textContent', 'Eduardo');
                expect(wrapper.childNodes[0].childNodes[1]).toBe(second);

                expect(wrapper.childNodes[0].childNodes[2]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[2]).toHaveProperty('textContent', 'Francesca');
                expect(wrapper.childNodes[0].childNodes[2]).toBe(third);

                expect(wrapper.childNodes[0].childNodes[3]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[3]).toHaveProperty('textContent', 'Gabriella');
                expect(wrapper.childNodes[0].childNodes[3]).toBe(otherOption);

                expect(wrapper.childNodes[0].childNodes[4]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[4]).toHaveProperty('textContent', 'Other');
                expect(wrapper.childNodes[0].childNodes[4]).not.toBe(otherOption);
            });

            it('should swap rows', () => {
                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option value={item}>{item}</option>
                        ))}
                    </select>,
                    wrapper
                );

                const option1 = wrapper.childNodes[0].childNodes[0];
                const option2 = wrapper.childNodes[0].childNodes[1];
                const option3 = wrapper.childNodes[0].childNodes[2];

                expect(option1).toHaveProperty('textContent', items[0]);
                expect(option2).toHaveProperty('textContent', items[1]);
                expect(option3).toHaveProperty('textContent', items[2]);

                DNA.render(
                    <select>
                        {items
                            .slice(0)
                            .reverse()
                            .map((item) => (
                                <option value={item}>{item}</option>
                            ))}
                    </select>,
                    wrapper
                );

                const option4 = wrapper.childNodes[0].childNodes[0];
                const option5 = wrapper.childNodes[0].childNodes[1];
                const option6 = wrapper.childNodes[0].childNodes[2];

                expect(option4).toHaveProperty('textContent', items[2]);
                expect(option5).toHaveProperty('textContent', items[1]);
                expect(option6).toHaveProperty('textContent', items[0]);

                expect(option1).toBe(option4);
                expect(option2).toBe(option5);
                expect(option3).toBe(option6);
            });

            it('should delete a row', () => {
                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option value={item}>{item}</option>
                        ))}
                    </select>,
                    wrapper
                );

                const option1 = wrapper.childNodes[0].childNodes[0];
                const option2 = wrapper.childNodes[0].childNodes[1];
                const option3 = wrapper.childNodes[0].childNodes[2];

                expect(option1).toHaveProperty('textContent', items[0]);
                expect(option2).toHaveProperty('textContent', items[1]);
                expect(option3).toHaveProperty('textContent', items[2]);

                DNA.render(
                    <select>
                        {items.slice(1).map((item) => (
                            <option value={item}>{item}</option>
                        ))}
                    </select>,
                    wrapper
                );

                const option4 = wrapper.childNodes[0].childNodes[0];
                const option5 = wrapper.childNodes[0].childNodes[1];

                expect(option1).toHaveProperty('textContent', items[1]);
                expect(option2).toHaveProperty('textContent', items[2]);
                expect(option4).toHaveProperty('textContent', items[1]);
                expect(option5).toHaveProperty('textContent', items[2]);

                expect(option1).toBe(option4);
                expect(option2).toBe(option5);
            });
        });

        describe('keyed', () => {
            const items = ['Alan', 'Brian', 'Carl'];
            const items2 = ['Daniel', 'Eduardo', 'Francesca', 'Gabriella'];

            it('should reuse non keyed elements', () => {
                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option value={item}>{item}</option>
                        ))}
                        <option
                            key="last"
                            value="other">
                            Other
                        </option>
                    </select>,
                    wrapper
                );

                expect(wrapper.childNodes[0]).toHaveProperty('tagName', 'SELECT');
                expect(wrapper.childNodes[0].childNodes).toHaveLength(4);

                const first = wrapper.childNodes[0].childNodes[0];
                expect(first).toHaveProperty('tagName', 'OPTION');
                expect(first).toHaveProperty('textContent', 'Alan');

                const second = wrapper.childNodes[0].childNodes[1];
                expect(second).toHaveProperty('tagName', 'OPTION');
                expect(second).toHaveProperty('textContent', 'Brian');

                const third = wrapper.childNodes[0].childNodes[2];
                expect(third).toHaveProperty('tagName', 'OPTION');
                expect(third).toHaveProperty('textContent', 'Carl');

                const otherOption = wrapper.childNodes[0].childNodes[3];
                expect(otherOption).toHaveProperty('tagName', 'OPTION');
                expect(otherOption).toHaveProperty('textContent', 'Other');

                DNA.render(
                    <select>
                        {items2.map((item) => (
                            <option value={item}>{item}</option>
                        ))}
                        <option
                            key="last"
                            value="other">
                            Other
                        </option>
                    </select>,
                    wrapper
                );

                expect(wrapper.childNodes[0]).toHaveProperty('tagName', 'SELECT');
                expect(wrapper.childNodes[0].childNodes).toHaveLength(5);

                expect(wrapper.childNodes[0].childNodes[0]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[0]).toHaveProperty('textContent', 'Daniel');
                expect(wrapper.childNodes[0].childNodes[0]).toBe(first);

                expect(wrapper.childNodes[0].childNodes[1]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[1]).toHaveProperty('textContent', 'Eduardo');
                expect(wrapper.childNodes[0].childNodes[1]).toBe(second);

                expect(wrapper.childNodes[0].childNodes[2]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[2]).toHaveProperty('textContent', 'Francesca');
                expect(wrapper.childNodes[0].childNodes[2]).toBe(third);

                expect(wrapper.childNodes[0].childNodes[3]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[3]).toHaveProperty('textContent', 'Gabriella');
                expect(wrapper.childNodes[0].childNodes[3]).not.toBe(otherOption);

                expect(wrapper.childNodes[0].childNodes[4]).toHaveProperty('tagName', 'OPTION');
                expect(wrapper.childNodes[0].childNodes[4]).toHaveProperty('textContent', 'Other');
                expect(wrapper.childNodes[0].childNodes[4]).toBe(otherOption);
            });

            it('should swap rows', () => {
                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option
                                key={item}
                                value={item}>
                                {item}
                            </option>
                        ))}
                    </select>,
                    wrapper
                );

                const option1 = wrapper.childNodes[0].childNodes[0];
                const option2 = wrapper.childNodes[0].childNodes[1];
                const option3 = wrapper.childNodes[0].childNodes[2];

                DNA.render(
                    <select>
                        {items
                            .slice(0)
                            .reverse()
                            .map((item) => (
                                <option
                                    key={item}
                                    value={item}>
                                    {item}
                                </option>
                            ))}
                    </select>,
                    wrapper
                );

                const option4 = wrapper.childNodes[0].childNodes[0];
                const option5 = wrapper.childNodes[0].childNodes[1];
                const option6 = wrapper.childNodes[0].childNodes[2];

                expect(option1).toHaveProperty('textContent', items[0]);
                expect(option2).toHaveProperty('textContent', items[1]);
                expect(option3).toHaveProperty('textContent', items[2]);
                expect(option4).toHaveProperty('textContent', items[2]);
                expect(option5).toHaveProperty('textContent', items[1]);
                expect(option6).toHaveProperty('textContent', items[0]);

                expect(option1).not.toBe(option4);
                expect(option1).toBe(option6);
                expect(option2).toBe(option5);
                expect(option3).not.toBe(option6);
                expect(option3).toBe(option4);
            });

            it('should add a row', () => {
                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option
                                key={item}
                                value={item}>
                                {item}
                            </option>
                        ))}
                    </select>,
                    wrapper
                );

                const option1 = wrapper.childNodes[0].childNodes[0];
                const option2 = wrapper.childNodes[0].childNodes[1];
                const option3 = wrapper.childNodes[0].childNodes[2];

                items.splice(1, 0, 'Dylan');

                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option
                                key={item}
                                value={item}>
                                {item}
                            </option>
                        ))}
                    </select>,
                    wrapper
                );

                const option4 = wrapper.childNodes[0].childNodes[0];
                const option5 = wrapper.childNodes[0].childNodes[2];
                const option6 = wrapper.childNodes[0].childNodes[3];
                expect(wrapper.childNodes[0].childNodes[1]).toHaveProperty('textContent', 'Dylan');
                expect(option1).toBe(option4);
                expect(option2).toBe(option5);
                expect(option3).toBe(option6);
            });

            it('should delete a row', () => {
                DNA.render(
                    <select>
                        {items.map((item) => (
                            <option
                                key={item}
                                value={item}>
                                {item}
                            </option>
                        ))}
                    </select>,
                    wrapper
                );

                const option1 = wrapper.childNodes[0].childNodes[0];
                const option2 = wrapper.childNodes[0].childNodes[1];
                const option3 = wrapper.childNodes[0].childNodes[2];

                DNA.render(
                    <select>
                        {items.slice(1).map((item) => (
                            <option
                                key={item}
                                value={item}>
                                {item}
                            </option>
                        ))}
                    </select>,
                    wrapper
                );

                const option4 = wrapper.childNodes[0].childNodes[0];
                const option5 = wrapper.childNodes[0].childNodes[1];
                expect(option1).toHaveProperty('textContent', items[0]);
                expect(option2).toHaveProperty('textContent', items[1]);
                expect(option3).toHaveProperty('textContent', items[2]);
                expect(option4).toHaveProperty('textContent', items[1]);
                expect(option5).toHaveProperty('textContent', items[2]);
                expect(option1).not.toBe(option4);
                expect(option2).toBe(option4);
                expect(option3).toBe(option5);
            });

            it('should delete nodes until the attached one', () => {
                const connectedCallback = vi.fn();
                const TestElement = DNA.define(
                    'test-render-12',
                    class TestElement extends DNA.Component {
                        connectedCallback() {
                            super.connectedCallback();
                            connectedCallback();
                        }
                    }
                );

                const ref = new TestElement();
                DNA.render(
                    <>
                        <h1>Title</h1>
                        <h2>Subtitle</h2>
                        <div ref={ref} />
                    </>,
                    wrapper
                );
                expect(connectedCallback).toHaveBeenCalled();
                expect(connectedCallback).toHaveBeenCalledOnce();
                DNA.render(
                    <>
                        <h1>Title</h1>
                        <div ref={ref} />
                    </>,
                    wrapper
                );
                expect(connectedCallback).toHaveBeenCalledOnce();
            });

            it('should correctly update nodes after Function render', () => {
                const Fn: DNA.FunctionComponent = () => (
                    <div
                        class="test"
                        data-ref={true}
                    />
                );

                const [, div1, div2] = DNA.render(
                    <>
                        <Fn />
                        <div
                            class="test"
                            // @ts-expect-error We are testing attribute handling
                            attr={true}
                            data-ref={true}
                        />
                    </>,
                    wrapper
                ) as [Comment, HTMLDivElement, HTMLDivElement];

                expect(wrapper.childNodes).toHaveLength(3);
                expect(div1).toHaveProperty('tagName', 'DIV');
                expect(div2).toHaveProperty('tagName', 'DIV');
                expect(div1.dataset.ref).toBe('');
                expect(div2.getAttribute('attr')).toBe('');
                expect(div2.dataset.ref).toBe('');

                const [, div3, div4] = DNA.render(
                    <>
                        <Fn />
                        <div
                            class="test"
                            // @ts-expect-error We are testing attribute handling
                            attr={undefined}
                            data-ref={undefined}
                        />
                    </>,
                    wrapper
                ) as [Comment, HTMLDivElement, HTMLDivElement];

                expect(wrapper.childNodes).toHaveLength(3);
                expect(div1).toHaveProperty('tagName', 'DIV');
                expect(div2).toHaveProperty('tagName', 'DIV');
                expect(div3.dataset.ref).toBe('');
                expect(div4.getAttribute('attr')).toBeNull();
                expect(div4.dataset.ref).toBeUndefined();

                expect(div1).toBe(div3);
                expect(div2).toBe(div4);
            });

            it('should correctly update nodes after nested Function renders', () => {
                const Parent = () => <Child key="2" />;
                const Child = () => (
                    <div
                        class="test"
                        data-ref={true}
                    />
                );

                const [comment1, comment2, div1, div2] = DNA.render(
                    <>
                        <Parent />
                        <div
                            class="test"
                            // @ts-expect-error We are testing attribute handling
                            attr={true}
                            data-ref={true}
                        />
                    </>,
                    wrapper
                ) as [Comment, Comment, HTMLDivElement, HTMLDivElement];

                expect(wrapper.childNodes).toHaveLength(4);
                expect(div1.tagName).toBe('DIV');
                expect(div2.tagName).toBe('DIV');
                expect(div1.dataset.ref).toBe('');
                expect(div2.getAttribute('attr')).toBe('');
                expect(div2.dataset.ref).toBe('');

                const [comment3, comment4, div3, div4] = DNA.render(
                    <>
                        <Parent />
                        <div
                            class="test"
                            // @ts-expect-error We are testing attribute handling
                            attr={undefined}
                            data-ref={undefined}
                        />
                    </>,
                    wrapper
                ) as [Comment, Comment, HTMLDivElement, HTMLDivElement];

                expect(wrapper.childNodes).toHaveLength(4);
                expect(div3.tagName).toBe('DIV');
                expect(div4.tagName).toBe('DIV');
                expect(div3.dataset.ref).toBe('');
                expect(div4.getAttribute('attr')).toBeNull();
                expect(div4.dataset.ref).toBeUndefined();

                expect(comment1).toBe(comment3);
                expect(comment2).toBe(comment4);
                expect(div1).toBe(div3);
                expect(div2).toBe(div4);

                const [comment5, comment6] = DNA.render(
                    <>
                        <Parent />
                        <div
                            class="test"
                            // @ts-expect-error We are testing attribute handling
                            attr={undefined}
                            data-ref={undefined}
                        />
                    </>,
                    wrapper
                ) as [Comment, Comment];

                expect(comment1).toBe(comment5);
                expect(comment2).toBe(comment6);
            });

            it('should render a list that declares the same key twice', () => {
                const template = () => [<li key="dup">first</li>, <li key="dup">second</li>];

                DNA.render(template(), wrapper);
                expect(wrapper.children.length).toBe(2);
                expect(wrapper.textContent).toBe('firstsecond');

                // a key cannot name the same node twice: the second of them is given a node of
                // its own, rather than the one the pass has already placed for the first
                DNA.render(template(), wrapper);
                expect(wrapper.children.length).toBe(2);
                expect(wrapper.textContent).toBe('firstsecond');

                DNA.render(template(), wrapper);
                expect(wrapper.children.length).toBe(2);
                expect(wrapper.textContent).toBe('firstsecond');
            });

            it('should render a key shared by an element and a function component', () => {
                const Fn: DNA.FunctionComponent = () => <b>fn</b>;
                const template = () => [<div key="dup" />, <Fn key="dup" />];

                DNA.render(template(), wrapper);
                expect(wrapper.querySelectorAll('div').length).toBe(1);
                expect(wrapper.querySelectorAll('b').length).toBe(1);

                DNA.render(template(), wrapper);
                expect(wrapper.querySelectorAll('div').length).toBe(1);
                expect(wrapper.querySelectorAll('b').length).toBe(1);
            });

            it('should render a list that declares the same key twice among other keys', () => {
                const template = () => [
                    <li key="a">a</li>,
                    <li key="dup">first</li>,
                    <li key="dup">second</li>,
                    <li key="b">b</li>,
                ];

                DNA.render(template(), wrapper);
                DNA.render(template(), wrapper);

                expect(wrapper.children.length).toBe(4);
                expect(wrapper.textContent).toBe('afirstsecondb');
            });
        });

        /**
         * The render reorders the child list first and moves the nodes once, at the end, so
         * that a reorder costs the minimum number of insertions instead of one per displaced
         * sibling. These tests pin the cost down: they count the operations the document
         * receives, because a regression here keeps producing the right tree, only slower.
         */
        describe('keyed nodes inside of a ref', () => {
            it('should render the slotted nodes again when the component is reconnected', () => {
                const TestElement = DNA.define(
                    'test-render-keyed-ref-1',
                    class extends DNA.Component {
                        list = document.createElement('div');

                        render() {
                            return (
                                <div ref={this.list}>
                                    {this.childNodesBySlot().map((node) => (
                                        <p key={node}>{node}</p>
                                    ))}
                                </div>
                            );
                        }
                    }
                );
                const element = new TestElement();
                const nodes = [document.createElement('span'), document.createElement('span')];
                element.append(...nodes);
                const parents = () => nodes.map((node) => node.parentElement);

                wrapper.appendChild(element);
                expect(parents()).toEqual(Array.from(element.list.children));
                for (let i = 0; i < 2; i++) {
                    element.remove();
                    expect(element.list.childNodes).toHaveLength(0);
                    wrapper.appendChild(element);
                    expect(element.list.children).toHaveLength(2);
                    expect(parents()).toEqual(Array.from(element.list.children));
                    expect(element.childNodesBySlot()).toEqual(nodes);
                }
            });

            it('should render the content again when the ref is rendered again', () => {
                const list = document.createElement('ul');
                const node = document.createElement('b');
                const template = (visible: boolean) => (
                    <div>
                        {visible && (
                            <ul ref={list}>
                                <li key="node">
                                    <b ref={node}>content</b>
                                </li>
                                <li key="text">text</li>
                            </ul>
                        )}
                    </div>
                );

                DNA.render(template(true), wrapper);
                expect(list.innerHTML).toBe('<li><b>content</b></li><li>text</li>');
                DNA.render(template(false), wrapper);
                expect(list.childNodes).toHaveLength(0);
                DNA.render(template(true), wrapper);
                expect(list.innerHTML).toBe('<li><b>content</b></li><li>text</li>');
            });

            it('should keep the keyed nodes when the ref moves to another parent', () => {
                const list = document.createElement('ul');
                const template = (first: boolean) => {
                    const content = (
                        <ul ref={list}>
                            <li key="a">a</li>
                            <li key="b">b</li>
                        </ul>
                    );
                    return (
                        <>
                            <div>{first && content}</div>
                            <p>{!first && content}</p>
                        </>
                    );
                };

                DNA.render(template(true), wrapper);
                const items = Array.from(list.children);
                DNA.render(template(false), wrapper);
                expect(list.parentElement).toHaveProperty('tagName', 'P');
                expect(Array.from(list.children)).toEqual(items);
                expect(list.children[0]).toBe(items[0]);
            });
        });

        describe('slotted nodes shared with another component', () => {
            const Inner = DNA.define(
                'test-render-shared-inner',
                class extends DNA.Component {
                    render() {
                        return (
                            <section>
                                <slot />
                            </section>
                        );
                    }
                }
            );

            const Outer = DNA.define(
                'test-render-shared-outer',
                class extends DNA.Component {
                    static get properties() {
                        return {
                            byRef: { type: Boolean },
                            empty: { type: Boolean },
                            swapped: { type: Boolean },
                            version: { type: Number },
                        };
                    }

                    declare byRef: boolean;
                    declare empty: boolean;
                    declare swapped: boolean;
                    version = 0;

                    inner = new Inner();

                    render() {
                        const nodes = this.childNodesBySlot();
                        const inner = this.byRef ? (
                            <test-render-shared-inner
                                key={`inner-${this.version}`}
                                ref={this.inner}>
                                {nodes}
                            </test-render-shared-inner>
                        ) : (
                            <test-render-shared-inner key={`inner-${this.version}`}>{nodes}</test-render-shared-inner>
                        );
                        const other = <hr key="other" />;
                        if (this.empty) {
                            return other;
                        }
                        return this.swapped ? [other, inner] : [inner, other];
                    }
                }
            );

            [true, false].forEach((byRef) => {
                describe(byRef ? 'passed by ref' : 'created by the template', () => {
                    let element: InstanceType<typeof Outer>;
                    let nodes: Node[];

                    const check = () => {
                        const section = element.querySelector('section') as HTMLElement;
                        expect(element.childNodesBySlot()).toEqual(nodes);
                        expect(Array.from(section.childNodes)).toEqual(nodes);
                        expect(element.querySelectorAll('span')).toHaveLength(2);
                    };

                    beforeEach(() => {
                        element = new Outer();
                        element.byRef = byRef;
                        nodes = [document.createElement('span'), document.createElement('span')];
                        element.append(...nodes);
                        wrapper.appendChild(element);
                        check();
                    });

                    it('should give the nodes back when the component is removed', () => {
                        element.remove();
                        expect(Array.from(element.childNodes)).toEqual(nodes);
                    });

                    it('should render the nodes when the component is added again', () => {
                        for (let i = 0; i < 2; i++) {
                            element.remove();
                            wrapper.appendChild(element);
                            check();
                        }
                    });

                    it('should render the nodes when the component is moved', () => {
                        const parent = document.createElement('div');
                        wrapper.appendChild(parent);
                        parent.appendChild(element);
                        check();
                        wrapper.appendChild(element);
                        check();
                    });

                    it('should render the nodes when an ancestor is removed and added again', () => {
                        wrapper.remove();
                        document.body.appendChild(wrapper);
                        check();
                    });

                    it('should keep the nodes when the other component is replaced', () => {
                        element.version++;
                        check();
                        element.remove();
                        wrapper.appendChild(element);
                        check();
                    });

                    it('should keep the nodes when the other component is moved or removed', () => {
                        element.swapped = true;
                        check();
                        element.swapped = false;
                        check();
                        element.empty = true;
                        expect(element.childNodesBySlot()).toEqual(nodes);
                        element.empty = false;
                        check();
                    });
                });
            });
        });

        describe('reconcile', () => {
            type Counters = {
                insertBefore: number;
                removeChild: number;
                /** operations addressed to a node that is not in the document any more */
                detached: number;
            };

            /**
             * Count the operations the document receives while running a render.
             * @param run The function to measure.
             * @returns The collected counters.
             */
            const count = (run: () => void): Counters => {
                const counters: Counters = { insertBefore: 0, removeChild: 0, detached: 0 };
                const proto = Node.prototype as unknown as {
                    insertBefore: (node: Node, ref: Node | null) => Node;
                    removeChild: (node: Node) => Node;
                    appendChild: (node: Node) => Node;
                };
                const insertBefore = proto.insertBefore;
                const removeChild = proto.removeChild;
                const appendChild = proto.appendChild;

                proto.insertBefore = function (this: Node, node: Node, ref: Node | null) {
                    counters.insertBefore++;
                    if (!this.isConnected) {
                        counters.detached++;
                    }
                    return insertBefore.call(this, node, ref);
                };
                proto.removeChild = function (this: Node, node: Node) {
                    counters.removeChild++;
                    if (!this.isConnected) {
                        counters.detached++;
                    }
                    return removeChild.call(this, node);
                };
                proto.appendChild = function (this: Node, node: Node) {
                    counters.insertBefore++;
                    if (!this.isConnected) {
                        counters.detached++;
                    }
                    return appendChild.call(this, node);
                };

                try {
                    run();
                } finally {
                    proto.insertBefore = insertBefore;
                    proto.removeChild = removeChild;
                    proto.appendChild = appendChild;
                }

                return counters;
            };

            describe('keyed reorder', () => {
                const SIZE = 100;
                // a row that did not exist before is built out of two nodes, the item and
                // its text, so its own construction is what the counters account for
                const NODES_PER_ROW = 2;

                const list = (ids: number[]) => ids.map((id) => <li key={id}>{id}</li>);

                let ids: number[];

                beforeEach(() => {
                    ids = Array.from({ length: SIZE }, (_, index) => index);
                    DNA.render(list(ids), wrapper);
                });

                /**
                 * Render the given order and return what it cost.
                 * @param next The identifiers to render, in order.
                 * @returns The collected counters.
                 */
                const reorder = (next: number[]) => {
                    const nodes = new Map(
                        Array.from(wrapper.children).map((node, index) => [ids[index], node] as const)
                    );
                    const counters = count(() => DNA.render(list(next), wrapper));

                    expect(Array.from(wrapper.children).map((node) => node.textContent)).toEqual(
                        next.map((id) => `${id}`)
                    );
                    // the nodes of the keys that survived are moved, never rebuilt
                    for (const id of next) {
                        const previous = nodes.get(id);
                        if (previous) {
                            expect(wrapper.children[next.indexOf(id)]).toBe(previous);
                        }
                    }
                    return counters;
                };

                it('should swap two rows with two insertions', () => {
                    const next = [...ids];
                    next[1] = ids[SIZE - 2];
                    next[SIZE - 2] = ids[1];

                    expect(reorder(next)).toEqual({ insertBefore: 2, removeChild: 0, detached: 0 });
                });

                it('should move the last row to the front with a single insertion', () => {
                    const next = [...ids];
                    next.unshift(next.pop() as number);

                    expect(reorder(next)).toEqual({ insertBefore: 1, removeChild: 0, detached: 0 });
                });

                it('should move the first row to the back with a single insertion', () => {
                    const next = [...ids];
                    next.push(next.shift() as number);

                    expect(reorder(next)).toEqual({ insertBefore: 1, removeChild: 0, detached: 0 });
                });

                it('should reverse the list moving every row but one', () => {
                    expect(reorder([...ids].reverse())).toEqual({
                        insertBefore: SIZE - 1,
                        removeChild: 0,
                        detached: 0,
                    });
                });

                it('should rotate the list moving the smaller side only', () => {
                    const next = [...ids.slice(3), ...ids.slice(0, 3)];

                    expect(reorder(next)).toEqual({ insertBefore: 3, removeChild: 0, detached: 0 });
                });

                it('should remove a row in the middle without touching the others', () => {
                    expect(reorder(ids.filter((id) => id !== 50))).toEqual({
                        insertBefore: 0,
                        removeChild: 1,
                        detached: 0,
                    });
                });

                it('should insert a row in the middle without touching the others', () => {
                    const next = [...ids];
                    next.splice(50, 0, 1000);

                    expect(reorder(next)).toEqual({
                        insertBefore: NODES_PER_ROW,
                        removeChild: 0,
                        detached: 0,
                    });
                });

                it('should append rows without touching the others', () => {
                    expect(reorder([...ids, 1000, 1001, 1002])).toEqual({
                        insertBefore: 3 * NODES_PER_ROW,
                        removeChild: 0,
                        detached: 0,
                    });
                });

                it('should leave the document alone when the order does not change', () => {
                    expect(reorder([...ids])).toEqual({ insertBefore: 0, removeChild: 0, detached: 0 });
                });

                it('should move a row and drop another one at the same time', () => {
                    const next = ids.filter((id) => id !== 10);
                    next.unshift(next.pop() as number);

                    expect(reorder(next)).toEqual({ insertBefore: 1, removeChild: 1, detached: 0 });
                });

                it('should move the whole content of a keyed function component', () => {
                    const Item: DNA.FunctionComponent<{ name: string }> = ({ name }) => (
                        <>
                            <span>{name}</span>
                            <i>{name}</i>
                        </>
                    );
                    const template = (names: string[]) =>
                        names.map((name) => (
                            <Item
                                key={name}
                                name={name}
                            />
                        ));

                    DNA.render(template(['a', 'b', 'c']), wrapper);
                    expect(wrapper.textContent).toBe('aabbcc');
                    const [spanA, spanB, spanC] = Array.from(wrapper.querySelectorAll('span'));

                    DNA.render(template(['c', 'a', 'b']), wrapper);
                    expect(wrapper.textContent).toBe('ccaabb');
                    expect(Array.from(wrapper.querySelectorAll('span'))).toEqual([spanC, spanA, spanB]);

                    DNA.render(template(['b', 'c']), wrapper);
                    expect(wrapper.textContent).toBe('bbcc');
                    expect(Array.from(wrapper.querySelectorAll('span'))).toEqual([spanB, spanC]);
                });
            });

            /**
             * Where a context sits among its siblings is remembered on the context itself, so that
             * finding it again costs a comparison rather than a walk of the list. One scan per node
             * is the shape a quadratic render takes, and it does not show in the operations the
             * document receives — the tree comes out right, only the renderer took longer to get
             * there. These count the scans instead, which is a number a machine cannot make up.
             */
            describe('list scans', () => {
                /**
                 * Count the list searches a render performs, and how many slots they walked.
                 * @param run The function to measure.
                 * @returns The number of searches and the slots they visited.
                 */
                const countScans = (run: () => void) => {
                    const proto = Array.prototype as unknown as { indexOf: (...args: unknown[]) => number };
                    const original = proto.indexOf;
                    let searches = 0;
                    let visited = 0;

                    proto.indexOf = function (this: unknown[], ...args: unknown[]) {
                        searches++;
                        visited += this.length;
                        return original.apply(this, args);
                    };
                    try {
                        run();
                    } finally {
                        proto.indexOf = original;
                    }

                    return { searches, visited };
                };

                const rows = (list: number[]) => list.map((id) => <li key={id}>{id}</li>);

                for (const size of [1000, 4000]) {
                    describe(`a list of ${size} rows`, () => {
                        const ids = Array.from({ length: size }, (_, index) => index);

                        it('should render again without searching the list', () => {
                            DNA.render(rows(ids), wrapper);
                            expect(countScans(() => DNA.render(rows(ids), wrapper))).toEqual({
                                searches: 0,
                                visited: 0,
                            });
                        });

                        it('should reverse without searching the list', () => {
                            DNA.render(rows(ids), wrapper);
                            const reversed = [...ids].reverse();

                            expect(countScans(() => DNA.render(rows(reversed), wrapper))).toEqual({
                                searches: 0,
                                visited: 0,
                            });
                        });

                        it('should append without searching the list', () => {
                            DNA.render(rows(ids), wrapper);
                            const appended = [...ids, ...Array.from({ length: 100 }, (_, index) => size + index)];

                            expect(countScans(() => DNA.render(rows(appended), wrapper))).toEqual({
                                searches: 0,
                                visited: 0,
                            });
                        });
                    });
                }
            });

            /**
             * The `class` and the `style` of a template are written as a map as often as they are
             * written as a string, and a map is a new object on every render — so the comparison
             * that stops an unchanged property never fires for them, and what the renderer writes
             * is decided one class and one declaration at a time. These count those writes: they
             * are the ones a list pays on every render, and they do not show in the tree.
             */
            describe('class and style writes', () => {
                /**
                 * Count what a render writes to the class list and to the style of a node.
                 * @param run The function to measure.
                 * @returns The collected counters.
                 */
                const countWrites = (run: () => void) => {
                    const tokens = DOMTokenList.prototype as unknown as Record<string, () => unknown>;
                    const declaration = CSSStyleDeclaration.prototype as unknown as Record<string, () => unknown>;
                    const originals: Record<string, () => unknown> = {};
                    const counters = { add: 0, remove: 0, setProperty: 0, removeProperty: 0 };

                    for (const [proto, keys] of [
                        [tokens, ['add', 'remove']],
                        [declaration, ['setProperty', 'removeProperty']],
                    ] as [Record<string, () => unknown>, string[]][]) {
                        for (const key of keys) {
                            const original = proto[key];
                            originals[key] = original;
                            proto[key] = function (this: unknown, ...args: unknown[]) {
                                counters[key as keyof typeof counters]++;
                                return (original as (...a: unknown[]) => unknown).apply(this, args);
                            } as () => unknown;
                        }
                    }
                    try {
                        run();
                    } finally {
                        tokens.add = originals.add;
                        tokens.remove = originals.remove;
                        declaration.setProperty = originals.setProperty;
                        declaration.removeProperty = originals.removeProperty;
                    }

                    return counters;
                };

                const rows = (count: number, highlighted: number) =>
                    Array.from({ length: count }, (_, position) => position).map((index) => (
                        <li
                            key={index}
                            class={{ highlighted: index === highlighted }}
                            style={{
                                color: 'red',
                                marginTop: '2px',
                                fontWeight: index === highlighted ? 'bold' : 'normal',
                            }}
                        />
                    ));

                it('should write nothing when a render changes neither', () => {
                    DNA.render(rows(200, -1), wrapper);

                    expect(countWrites(() => DNA.render(rows(200, -1), wrapper))).toEqual({
                        add: 0,
                        remove: 0,
                        setProperty: 0,
                        removeProperty: 0,
                    });
                });

                it('should write only what changed when one row changes', () => {
                    DNA.render(rows(200, -1), wrapper);

                    // the class the row gains, and the one declaration of its style that differs
                    expect(countWrites(() => DNA.render(rows(200, 7), wrapper))).toEqual({
                        add: 1,
                        remove: 0,
                        setProperty: 1,
                        removeProperty: 0,
                    });
                });

                it('should take back only what it had given', () => {
                    DNA.render(rows(200, 7), wrapper);

                    // the highlighted row loses its class, and its bold weight goes back to normal
                    expect(countWrites(() => DNA.render(rows(200, -1), wrapper))).toEqual({
                        add: 0,
                        remove: 1,
                        setProperty: 1,
                        removeProperty: 0,
                    });
                });
            });

            /**
             * A key is a way of finding a node again when it has moved. Most updates move nothing —
             * a class, a label, a selection — and the node the key names is the one the walk is
             * already looking at. Finding it there costs a comparison; looking the key up costs a
             * search of the map, once per keyed node, on every render.
             */
            describe('key lookups', () => {
                /**
                 * Count the key searches a render performs. A render reads two maps: the keys of a
                 * fragment, searched by the key a template declares, and the positions of the nodes
                 * of a parent, searched by node — so what is not a node is a key.
                 * @param run The function to measure.
                 * @returns The number of keys searched for.
                 */
                const countLookups = (run: () => void) => {
                    const proto = Map.prototype as unknown as { get: (...args: unknown[]) => unknown };
                    const original = proto.get;
                    let searches = 0;

                    proto.get = function (this: Map<unknown, unknown>, ...args: unknown[]) {
                        if (!(args[0] instanceof Node)) {
                            searches++;
                        }
                        return original.apply(this, args);
                    };
                    try {
                        run();
                    } finally {
                        proto.get = original;
                    }

                    return searches;
                };

                const ids = Array.from({ length: 200 }, (_, index) => index);
                const rows = (list: number[], highlighted: number) =>
                    list.map((id) => (
                        <li
                            key={id}
                            class={{ highlighted: id === highlighted }}
                        />
                    ));

                it('should look up no key when the order does not change', () => {
                    DNA.render(rows(ids, -1), wrapper);

                    // the node each key names is the one the cursor is already on
                    expect(countLookups(() => DNA.render(rows(ids, 7), wrapper))).toBe(0);
                });

                it('should look up only the keys of the rows that moved', () => {
                    DNA.render(rows(ids, -1), wrapper);
                    const swapped = [...ids];
                    swapped[1] = ids[198];
                    swapped[198] = ids[1];

                    // the rows that moved, and nothing for the ones that did not
                    expect(countLookups(() => DNA.render(rows(swapped, -1), wrapper))).toBeLessThan(4);
                    expect(wrapper.children.length).toBe(ids.length);
                });

                it('should give a context of its own to a key declared twice', () => {
                    const template = () => [<li key="dup">first</li>, <li key="dup">second</li>];

                    DNA.render(template(), wrapper);
                    DNA.render(template(), wrapper);
                    DNA.render(template(), wrapper);

                    // the pass that placed the first one cannot place it again for the second
                    expect(wrapper.children.length).toBe(2);
                    expect(wrapper.textContent).toBe('firstsecond');
                });
            });

            /**
             * A context is allocated once per node a template renders, so a list of a thousand
             * rows makes thousands of them. What a render keeps while it walks — how deep it is,
             * where it is among the children of a parent, what it moved, what it detached — is
             * true of the render and not of the nodes it visits, and a field for each of those on
             * every context is a slot held empty thousands of times over. This says which fields
             * a context carries, so that adding one is a decision and not an accident.
             *
             * Four of them are the state of the hooks, which a context holds since it became the
             * one object a fragment is: only the marker of a function component ever fills them,
             * and the rest of the nodes carry them empty — the price of not allocating a second
             * object, and a pointer each way, for every fragment that renders.
             */
            describe('what a context carries', () => {
                it('should hold no field belonging to the render', () => {
                    DNA.render(
                        <ul>
                            <li key="a">
                                <span>a</span>
                            </li>
                        </ul>,
                        wrapper
                    );

                    // the context of a node the renderer created lives in the children of its
                    // parent; only a render root keeps one on the node itself
                    const root = Object.getOwnPropertySymbols(wrapper)
                        .map((symbol) => (wrapper as unknown as Record<symbol, unknown>)[symbol])
                        .find(
                            (candidate): candidate is { children: Record<string, unknown>[] } =>
                                !!candidate && typeof candidate === 'object' && 'children' in candidate
                        );

                    expect(root).toBeDefined();
                    const context = (root as { children: Record<string, unknown>[] }).children[0];
                    const fields = Object.keys(context);
                    for (const field of ['contexts', '_cursor', '_shift', '_detached', '_depth', '_releasing']) {
                        expect(fields).not.toContain(field);
                    }
                    expect(fields).toHaveLength(21);
                });
            });

            describe('teardown', () => {
                it('should not empty the subtree of a removed node', () => {
                    const rows = Array.from({ length: 20 }, (_, index) => index);
                    const template = (list: number[]) =>
                        list.map((id) => (
                            <p key={id}>
                                <span>
                                    <b>{id}</b>
                                </span>
                            </p>
                        ));

                    DNA.render(template(rows), wrapper);
                    expect(wrapper.querySelectorAll('b')).toHaveLength(20);

                    // the content of a detached row is never seen again, so taking it apart
                    // node by node would have no observable effect; and since the render
                    // dropped every row, the parent is emptied in a single operation instead
                    // of being asked to remove them one at a time
                    const counters = count(() => DNA.render(template([]), wrapper));

                    expect(counters).toEqual({ insertBefore: 0, removeChild: 0, detached: 0 });
                    expect(wrapper.childNodes).toHaveLength(0);
                });

                it('should empty a node the template did not create', () => {
                    // the code that owns the node keeps a reference to it, so it must not be
                    // handed back with the children of a render that no longer exists
                    const list = document.createElement('ul');
                    const template = (show: boolean) =>
                        show ? (
                            <div>
                                <ul ref={list}>
                                    {['a', 'b', 'c'].map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        ) : null;

                    DNA.render(template(true), wrapper);
                    expect(list.childNodes).toHaveLength(3);

                    DNA.render(template(false), wrapper);
                    expect(list.childNodes).toHaveLength(0);

                    DNA.render(template(true), wrapper);
                    expect(list.childNodes).toHaveLength(3);
                });

                // a context that holds nothing to release is dropped without being walked
            });
        });
    },
    10 * 1000
);
