// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, ToggleButton } from '@/ui/buttons';
import type { ToolboxTool } from '@/ui/toolbox';
import { Toolbox } from '@/ui/toolbox/toolbox';

/** A button the way a caller builds it. `data-tool` is for the tests to find it. */
const buttonFor = <T extends Button>(
    ButtonClass: new () => T,
    id: string
): T => {
    const button = new ButtonClass();
    button.title = id.toUpperCase();
    button.icon = 'fa-solid fa-circle';
    button.dataset.tool = id;
    return button;
};

/** A tool that opens the panel, with a plain button: any button will do. */
const tool = (id: string, extra: Partial<ToolboxTool> = {}): ToolboxTool => ({
    id,
    title: id.toUpperCase(),
    button: buttonFor(Button, id),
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

/** The button of a tool. */
const buttonOf = (toolbox: Toolbox, id: string): HTMLElement =>
    toolbox.elems.toolbar.querySelector(`[data-tool="${id}"]`) as HTMLElement;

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
            expect(wrapperOf(toolbox, 'a').hidden).toBe(false);
            expect(wrapperOf(toolbox, 'b').hidden).toBe(true);
        });

        it('titles the panel with the title of the tool, not the one of its button', () => {
            const toolbox = new Toolbox();
            toolbox.addTool(tool('a', { title: 'Layers of the map' }));
            document.body.append(toolbox);

            buttonOf(toolbox, 'a').click();

            expect(buttonOf(toolbox, 'a').title).toBe('A');
            expect(toolbox.elems.panel.label).toBe('Layers of the map');
        });

        it('retitles the panel at once when the title of the open tool changes', () => {
            const toolbox = create(['a', 'b'], { active: 'a' });

            toolbox.setToolTitle('a', 'Renamed');

            expect(toolbox.elems.panel.label).toBe('Renamed');
            expect(toolbox.active).toBe('a');
        });

        it('keeps the new title for when its tool opens, and leaves the panel alone until then', () => {
            const toolbox = create(['a', 'b'], { active: 'a' });

            toolbox.setToolTitle('b', 'Renamed');
            expect(toolbox.elems.panel.label).toBe('A');

            buttonOf(toolbox, 'b').click();
            expect(toolbox.elems.panel.label).toBe('Renamed');
        });

        it('titles the panel with an empty header when the title is removed', () => {
            const toolbox = create(['a'], { active: 'a' });

            toolbox.setToolTitle('a', undefined);

            expect(toolbox.elems.panel.label).toBe('');
        });

        it('ignores a title for a tool that does not exist, and does not announce anything', () => {
            const toolbox = create(['a'], { active: 'a' });
            const onChange = vi.fn();
            toolbox.addEventListener('toolchange', onChange);

            toolbox.setToolTitle('zzz', 'Nope');

            expect(toolbox.elems.panel.label).toBe('A');
            expect(onChange).not.toHaveBeenCalled();
        });

        it('applies a title set before the toolbox has rendered', () => {
            const toolbox = new Toolbox();
            toolbox.setAttribute('active', 'a');
            toolbox.addTool(tool('a'));
            toolbox.setToolTitle('a', 'Early');
            document.body.append(toolbox);

            expect(toolbox.elems.panel.label).toBe('Early');
        });

        it('works with any button, and sets no attribute on it', () => {
            const toolbox = new Toolbox();
            toolbox.addTool(tool('a'));
            toolbox.addTool(tool('b'));
            document.body.append(toolbox);
            const names = () =>
                ['a', 'b'].map((id) =>
                    buttonOf(toolbox, id).getAttributeNames()
                );
            const before = names();
            const observer = new MutationObserver(() => {});
            observer.observe(toolbox.elems.toolbar, {
                attributes: true,
                subtree: true,
            });

            buttonOf(toolbox, 'a').click();
            buttonOf(toolbox, 'b').click();
            buttonOf(toolbox, 'b').click();
            toolbox.elems.panel.elems.close.click();

            expect(toolbox.active).toBeNull();
            expect(names()).toEqual(before);
            // Nothing in the toolbar was touched, apart from the focus ring and
            // the like that the buttons manage themselves.
            const touched = observer
                .takeRecords()
                .filter((record) => record.attributeName !== 'tabindex');
            observer.disconnect();
            expect(touched).toHaveLength(0);
        });

        it('lets the click of a tool go on, to whoever listens to its button', () => {
            const toolbox = create(['a']);
            const onClick = vi.fn();
            buttonOf(toolbox, 'a').addEventListener('click', onClick);
            document.body.addEventListener('click', onClick);

            buttonOf(toolbox, 'a').click();

            // Once on the button and once more on the body, as it bubbles.
            expect(onClick).toHaveBeenCalledTimes(2);
            expect(toolbox.active).toBe('a');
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
            expect(toolbox.elems.panel.label).toBe('B');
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

        it('keeps the openchange of the panel inside', () => {
            const toolbox = create();
            const onOpenChange = vi.fn();
            document.body.addEventListener('openchange', onOpenChange);

            buttonOf(toolbox, 'a').click();
            toolbox.elems.panel.elems.close.click();

            expect(onOpenChange).not.toHaveBeenCalled();
        });
    });

    describe('toolclick', () => {
        it('is dispatched for the click on a tool with content, from the toolbox', () => {
            const toolbox = create();
            const onClick = vi.fn();
            document.body.addEventListener('toolclick', onClick);

            buttonOf(toolbox, 'a').click();
            buttonOf(toolbox, 'b').click();

            expect(onClick).toHaveBeenCalledTimes(2);
            expect(onClick.mock.calls.map(([e]) => e.detail)).toEqual([
                { id: 'a' },
                { id: 'b' },
            ]);
            expect(onClick.mock.calls[0][0].target).toBe(toolbox);
        });

        it('comes after the tool has opened or closed: toolchange first, and active is the new one', () => {
            const toolbox = create();
            const seen: string[] = [];
            toolbox.addEventListener('toolchange', () => seen.push('change'));
            toolbox.addEventListener('toolclick', () =>
                seen.push(`click:${toolbox.active}`)
            );

            buttonOf(toolbox, 'a').click();
            buttonOf(toolbox, 'a').click();

            expect(seen).toEqual(['change', 'click:a', 'change', 'click:null']);
        });

        it('is dispatched for an action too, which opens nothing', () => {
            const toolbox = create(['a']);
            toolbox.addTool({
                id: 'home',
                button: buttonFor(Button, 'home'),
            });
            const onClick = vi.fn();
            toolbox.addEventListener('toolclick', onClick);

            buttonOf(toolbox, 'home').click();

            expect(onClick).toHaveBeenCalledTimes(1);
            expect(onClick.mock.calls[0][0].detail).toEqual({ id: 'home' });
            expect(toolbox.active).toBeNull();
        });

        it('is dispatched once for a click on the control inside the button', () => {
            const toolbox = create(['a']);
            const onClick = vi.fn();
            toolbox.addEventListener('toolclick', onClick);

            buttonOf(toolbox, 'a').querySelector('button')?.click();

            expect(onClick).toHaveBeenCalledTimes(1);
            expect(toolbox.active).toBe('a');
        });

        it('is not dispatched for a click that is not on the button of a tool', () => {
            const toolbox = create(['a']);
            const onClick = vi.fn();
            toolbox.addEventListener('toolclick', onClick);

            toolbox.elems.toolbar.click();
            toolbox.elems.panel.click();

            expect(onClick).not.toHaveBeenCalled();
        });

        it('leaves the click itself to whoever listens to the button', () => {
            const toolbox = create(['a']);
            const onButtonClick = vi.fn();
            buttonOf(toolbox, 'a').addEventListener('click', onButtonClick);

            buttonOf(toolbox, 'a').click();

            expect(onButtonClick).toHaveBeenCalledTimes(1);
        });
    });

    describe('style of the panel', () => {
        it('is left to CSS: the active attribute is the selector of each tool', () => {
            const toolbox = create();
            const { panel } = toolbox.elems;

            buttonOf(toolbox, 'a').click();
            expect(toolbox.matches("[active='a']")).toBe(true);
            expect(panel.getAttribute('style')).toBeNull();
            expect([...panel.classList].sort()).toEqual([
                'panel-component',
                'toolbox__panel',
                'web-component',
            ]);

            buttonOf(toolbox, 'b').click();
            expect(toolbox.matches("[active='b']")).toBe(true);

            buttonOf(toolbox, 'b').click();
            expect(toolbox.hasAttribute('active')).toBe(false);
        });
    });

    describe('action tools', () => {
        const action = (
            id: string,
            ButtonClass: new () => Button = Button
        ): ToolboxTool => ({
            id,
            title: id.toUpperCase(),
            button: buttonFor(ButtonClass, id),
        });

        it('adds the button to the toolbar, in order, and no content to the panel', () => {
            const toolbox = new Toolbox();
            toolbox.addTool(tool('a'));
            toolbox.addTool(action('home'));
            document.body.append(toolbox);
            toolbox.addTool(tool('b'));

            const ids = [
                ...toolbox.elems.toolbar.querySelectorAll('[data-tool]'),
            ].map((button) => (button as HTMLElement).dataset.tool);
            expect(ids).toEqual(['a', 'home', 'b']);
            expect(toolbox.elems.panel.elems.content.children).toHaveLength(2);
        });

        it('does not open the panel: its button is for whoever built it', () => {
            const toolbox = create(['a']);
            const home = action('home');
            const onClick = vi.fn();
            home.button.addEventListener('click', onClick);
            toolbox.addTool(home);

            home.button.click();

            expect(onClick).toHaveBeenCalledTimes(1);
            expect(toolbox.active).toBeNull();
            expect(toolbox.elems.panel.open).toBe(false);
        });

        it('does not open the panel with the active attribute either', () => {
            const toolbox = create(['a']);
            toolbox.addTool(action('home'));

            toolbox.active = 'home';

            expect(toolbox.elems.panel.open).toBe(false);
        });

        it('leaves a toggle that is an action to itself: its change goes on', () => {
            const toolbox = create(['a']);
            const toggle = action('measure', ToggleButton);
            toolbox.addTool(toggle);
            const onChange = vi.fn();
            document.body.addEventListener('change', onChange);

            toggle.button.click();

            expect(onChange).toHaveBeenCalledTimes(1);
            expect(toolbox.active).toBeNull();
        });

        it('does not stop a toggle used as the button of a tool from flipping itself', () => {
            const toolbox = new Toolbox();
            toolbox.addTool(
                tool('a', { button: buttonFor(ToggleButton, 'a') })
            );
            document.body.append(toolbox);
            const onChange = vi.fn();
            document.body.addEventListener('change', onChange);

            buttonOf(toolbox, 'a').click();

            // It opens the panel by its click, and the toggle does its own thing.
            expect(toolbox.active).toBe('a');
            expect(buttonOf(toolbox, 'a').hasAttribute('pressed')).toBe(true);
            expect(onChange).toHaveBeenCalledTimes(1);
        });

        it('is removed with removeTool, and replaced by a tool with the same id', () => {
            const toolbox = create(['a']);
            toolbox.addTool(action('home'));
            toolbox.addTool(action('print'));

            toolbox.removeTool('home');
            expect(buttonOf(toolbox, 'home')).toBeNull();

            toolbox.addTool(tool('print'));
            expect(
                toolbox.querySelectorAll('[data-tool="print"]')
            ).toHaveLength(1);
            buttonOf(toolbox, 'print').click();
            expect(toolbox.active).toBe('print');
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

            expect(toolbox.querySelectorAll('[data-tool="a"]')).toHaveLength(1);
            expect(toolbox.active).toBe('a');
            expect(toolbox.elems.panel.label).toBe('New');
            expect(toolbox.elems.panel.elems.content.contains(content)).toBe(
                true
            );
        });
    });
});
