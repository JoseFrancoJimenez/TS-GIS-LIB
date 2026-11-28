// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ToolboxTool } from '@/ui/toolbox';
import { Toolbox } from '@/ui/toolbox/toolbox';

const tool = (id: string, extra: Partial<ToolboxTool> = {}): ToolboxTool => ({
    id,
    title: id.toUpperCase(),
    icon: 'fa-solid fa-circle',
    content: document.createElement('div'),
    ...extra,
});

const create = (
    ids: string[] = ['a', 'b'],
    attrs: Record<string, string> = {}
): Toolbox => {
    const element = new Toolbox();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    for (const id of ids) element.addTool(tool(id));
    return document.body.appendChild(element);
};

/** The toggle button of a tool. */
const buttonOf = (toolbox: Toolbox, id: string): HTMLElement =>
    toolbox.elems.toolbar.querySelector(
        `toggle-button-component[data-tool="${id}"]`
    ) as HTMLElement;

/** Whether the button of a tool shows it as the active one. */
const isPressed = (toolbox: Toolbox, id: string): boolean =>
    buttonOf(toolbox, id).hasAttribute('pressed');

/** The element that holds the content of a tool in the panel. */
const wrapperOf = (toolbox: Toolbox, id: string): HTMLElement =>
    toolbox.elems.panel.elems.content.children[
        ['a', 'b', 'c'].indexOf(id)
    ] as HTMLElement;

afterEach(() => {
    document.body.replaceChildren();
});

describe('Toolbox', () => {
    describe('render', () => {
        it('holds a toolbar and a closed panel', () => {
            const toolbox = create([]);
            const { toolbar, panel } = toolbox.elems;

            expect(toolbox.classList.contains('toolbox-component')).toBe(true);
            expect(toolbar.tagName.toLowerCase()).toBe('toolbar-component');
            expect(panel.tagName.toLowerCase()).toBe('panel-component');
            expect(panel.open).toBe(false);
            expect(toolbox.active).toBeNull();
        });

        it('adds a button and a hidden content for each tool, also before it is connected', () => {
            const toolbox = new Toolbox();
            const content = document.createElement('p');
            toolbox.addTool(tool('a', { content }));
            document.body.append(toolbox);
            toolbox.addTool(tool('b'));

            expect(buttonOf(toolbox, 'a').getAttribute('title')).toBe('A');
            expect(buttonOf(toolbox, 'b')).not.toBeNull();
            expect(wrapperOf(toolbox, 'a').contains(content)).toBe(true);
            expect(wrapperOf(toolbox, 'a').hidden).toBe(true);
            expect(wrapperOf(toolbox, 'b').hidden).toBe(true);
        });

        it('passes the orientation and the label to the toolbar', () => {
            const toolbox = create([], {
                orientation: 'horizontal',
                label: 'Map tools',
            });
            const { toolbar } = toolbox.elems;

            expect(toolbar.orientation).toBe('horizontal');
            expect(toolbar.label).toBe('Map tools');

            toolbox.orientation = 'vertical';
            toolbox.label = 'Tools';
            expect(toolbar.orientation).toBe('vertical');
            expect(toolbar.label).toBe('Tools');
        });

        it('reads the placement and the alignment, falling back to the default', () => {
            const toolbox = create([]);
            expect(toolbox.placement).toBe('right');
            expect(toolbox.alignment).toBe('start');

            toolbox.placement = 'above';
            toolbox.alignment = 'end';
            expect(toolbox.placement).toBe('above');
            expect(toolbox.alignment).toBe('end');

            toolbox.setAttribute('placement', 'nowhere');
            expect(toolbox.placement).toBe('right');
        });
    });

    describe('active tool', () => {
        it('opens the panel with the tool when its button is clicked', () => {
            const toolbox = create();

            buttonOf(toolbox, 'a').click();

            const { panel } = toolbox.elems;
            expect(toolbox.active).toBe('a');
            expect(panel.open).toBe(true);
            expect(panel.label).toBe('A');
            expect(isPressed(toolbox, 'a')).toBe(true);
            expect(wrapperOf(toolbox, 'a').hidden).toBe(false);
            expect(wrapperOf(toolbox, 'b').hidden).toBe(true);
        });

        it('closes the panel when the active tool is clicked again', () => {
            const toolbox = create();

            buttonOf(toolbox, 'a').click();
            buttonOf(toolbox, 'a').click();

            expect(toolbox.active).toBeNull();
            expect(toolbox.elems.panel.open).toBe(false);
            expect(wrapperOf(toolbox, 'a').hidden).toBe(true);
        });

        it('switches tools in the same panel', () => {
            const toolbox = create();

            buttonOf(toolbox, 'a').click();
            buttonOf(toolbox, 'b').click();

            expect(toolbox.active).toBe('b');
            expect(toolbox.elems.panel.open).toBe(true);
            expect(toolbox.elems.panel.label).toBe('B');
            expect(isPressed(toolbox, 'a')).toBe(false);
            expect(wrapperOf(toolbox, 'a').hidden).toBe(true);
            expect(wrapperOf(toolbox, 'b').hidden).toBe(false);
        });

        it('keeps the content of a closed tool in the page', () => {
            const content = document.createElement('input');
            const toolbox = new Toolbox();
            toolbox.addTool(tool('a', { content }));
            document.body.append(toolbox);

            buttonOf(toolbox, 'a').click();
            content.value = 'typed';
            buttonOf(toolbox, 'a').click();

            expect(content.isConnected).toBe(true);
            expect(content.value).toBe('typed');
        });

        it('follows the active attribute and property', () => {
            const toolbox = create();

            toolbox.active = 'b';
            expect(toolbox.elems.panel.open).toBe(true);
            expect(toolbox.elems.panel.label).toBe('B');

            toolbox.removeAttribute('active');
            expect(toolbox.elems.panel.open).toBe(false);
        });

        it('starts with the tool named by the active attribute', () => {
            const toolbox = create(['a', 'b'], { active: 'b' });

            expect(toolbox.elems.panel.open).toBe(true);
            expect(isPressed(toolbox, 'b')).toBe(true);
        });

        it('keeps the panel closed for a tool that does not exist, and opens it when it is added', () => {
            const toolbox = create(['a'], { active: 'b' });
            expect(toolbox.elems.panel.open).toBe(false);

            toolbox.addTool(tool('b'));

            expect(toolbox.elems.panel.open).toBe(true);
            expect(toolbox.elems.panel.label).toBe('B');
        });

        it('does not forget an active tool that is still to come when another is chosen', () => {
            const toolbox = create(['a']);
            buttonOf(toolbox, 'a').click();

            toolbox.active = 'later';

            expect(toolbox.active).toBe('later');
            expect(toolbox.elems.panel.open).toBe(false);
        });
    });

    describe('closing from the panel', () => {
        it('closes with the close button of the panel', () => {
            const toolbox = create(['a'], { active: 'a' });

            toolbox.elems.panel.elems.close.click();

            expect(toolbox.active).toBeNull();
            expect(toolbox.elems.panel.open).toBe(false);
            expect(isPressed(toolbox, 'a')).toBe(false);
        });

        it('closes with Escape', () => {
            const toolbox = create(['a'], { active: 'a' });

            toolbox.elems.panel.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
            );

            expect(toolbox.active).toBeNull();
        });

        it('gives the focus back to the button of the tool', () => {
            const toolbox = create(['a'], { active: 'a' });
            const close = toolbox.elems.panel.elems.close.querySelector(
                'button'
            ) as HTMLButtonElement;
            close.focus();

            toolbox.elems.panel.elems.close.click();

            expect(document.activeElement).toBe(
                buttonOf(toolbox, 'a').querySelector('button')
            );
        });
    });

    describe('toolchange', () => {
        it('is dispatched once per change, from the toolbox', () => {
            const toolbox = create();
            const onChange = vi.fn();
            document.body.addEventListener('toolchange', onChange);

            buttonOf(toolbox, 'a').click();
            buttonOf(toolbox, 'b').click();
            buttonOf(toolbox, 'b').click();

            expect(onChange).toHaveBeenCalledTimes(3);
            expect(onChange.mock.calls.map(([e]) => e.detail)).toEqual([
                { active: 'a' },
                { active: 'b' },
                { active: null },
            ]);
            expect(onChange.mock.calls[0][0].target).toBe(toolbox);
        });

        it('is not dispatched when nothing changes', () => {
            const toolbox = create(['a'], { active: 'a' });
            const onChange = vi.fn();
            toolbox.addEventListener('toolchange', onChange);

            toolbox.setAttribute('active', 'a');
            toolbox.label = 'Tools';

            expect(onChange).not.toHaveBeenCalled();
        });

        it('keeps the openchange of the panel and the change of the buttons inside', () => {
            const toolbox = create();
            const onOpenChange = vi.fn();
            const onChange = vi.fn();
            document.body.addEventListener('openchange', onOpenChange);
            document.body.addEventListener('change', onChange);

            buttonOf(toolbox, 'a').click();
            toolbox.elems.panel.elems.close.click();

            expect(onOpenChange).not.toHaveBeenCalled();
            expect(onChange).not.toHaveBeenCalled();
        });
    });

    describe('size and style of the panel', () => {
        it('uses the width of the active tool, and drops it for one without', () => {
            const toolbox = new Toolbox();
            toolbox.addTool(tool('a', { width: '30rem' }));
            toolbox.addTool(tool('b'));
            document.body.append(toolbox);
            const { panel } = toolbox.elems;

            toolbox.active = 'a';
            expect(panel.style.getPropertyValue('--panel-width')).toBe('30rem');

            toolbox.active = 'b';
            expect(panel.style.getPropertyValue('--panel-width')).toBe('');
        });

        it('uses the max height of the active tool for the content, and drops it for one without', () => {
            const toolbox = new Toolbox();
            toolbox.addTool(tool('a', { maxHeight: '12rem' }));
            toolbox.addTool(tool('b'));
            document.body.append(toolbox);
            const { panel } = toolbox.elems;

            toolbox.active = 'a';
            expect(
                panel.style.getPropertyValue('--panel-content-max-height')
            ).toBe('12rem');

            toolbox.active = 'b';
            expect(
                panel.style.getPropertyValue('--panel-content-max-height')
            ).toBe('');
        });

        it('puts the classes of the active tool on the panel only while it is active', () => {
            const toolbox = new Toolbox();
            toolbox.addTool(tool('a', { classNames: ['wide', 'table'] }));
            toolbox.addTool(tool('b', { classNames: ['narrow'] }));
            document.body.append(toolbox);
            const { panel } = toolbox.elems;

            toolbox.active = 'a';
            expect(panel.classList.contains('wide')).toBe(true);
            expect(panel.classList.contains('table')).toBe(true);

            toolbox.active = 'b';
            expect(panel.classList.contains('wide')).toBe(false);
            expect(panel.classList.contains('narrow')).toBe(true);

            toolbox.active = null;
            expect(panel.classList.contains('narrow')).toBe(false);
            expect(panel.classList.contains('toolbox__panel')).toBe(true);
        });
    });

    describe('changing the tools', () => {
        it('removes the button and the content of a tool', () => {
            const toolbox = create();

            toolbox.removeTool('a');

            expect(buttonOf(toolbox, 'a')).toBeNull();
            expect(toolbox.elems.panel.elems.content.children).toHaveLength(1);
        });

        it('closes the panel when the active tool is removed', () => {
            const toolbox = create(['a', 'b'], { active: 'a' });

            toolbox.removeTool('a');

            expect(toolbox.active).toBeNull();
            expect(toolbox.elems.panel.open).toBe(false);
        });

        it('replaces a tool that has the same id, keeping it active', () => {
            const toolbox = create(['a'], { active: 'a' });
            const content = document.createElement('p');

            toolbox.addTool(tool('a', { title: 'New', content }));

            expect(
                toolbox.querySelectorAll('toggle-button-component')
            ).toHaveLength(1);
            expect(toolbox.active).toBe('a');
            expect(toolbox.elems.panel.label).toBe('New');
            expect(toolbox.elems.panel.elems.content.contains(content)).toBe(
                true
            );
        });
    });
});
