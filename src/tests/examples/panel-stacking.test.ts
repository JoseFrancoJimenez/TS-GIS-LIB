// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { stackPanels } from '@/examples/app/toolbars/panel-stacking';
import { Button } from '@/ui/buttons';
import { Toolbox } from '@/ui/toolbox';

/** A toolbox with a tool with content for each id. */
const createToolbox = (...ids: string[]): Toolbox => {
    const toolbox = new Toolbox();
    for (const id of ids) {
        const button = new Button();
        button.title = id;
        toolbox.addTool({
            id,
            title: id,
            button,
            content: document.createElement('div'),
        });
    }
    return document.body.appendChild(toolbox);
};

/** The `z-index` of the panel of a toolbox, as the page set it. */
const zOf = (toolbox: Toolbox): string => toolbox.elems.panel.style.zIndex;

afterEach(() => {
    document.body.replaceChildren();
});

describe('stackPanels', () => {
    it('puts the panel that was opened last in front of the others', () => {
        const [a, b, c] = [
            createToolbox('t'),
            createToolbox('t'),
            createToolbox('t'),
        ];
        stackPanels([a, b, c]);

        a.active = 't';
        expect(zOf(a)).toBe('1');

        b.active = 't';
        expect([zOf(a), zOf(b)]).toEqual(['1', '2']);

        c.active = 't';
        expect([zOf(a), zOf(b), zOf(c)]).toEqual(['1', '2', '3']);
    });

    it('does not follow the order of the toolboxes in the page', () => {
        const [first, second] = [createToolbox('t'), createToolbox('t')];
        stackPanels([first, second]);

        second.active = 't';
        first.active = 't';

        expect(zOf(second)).toBe('1');
        expect(zOf(first)).toBe('2');
    });

    it('brings a panel to the front when it is opened again', () => {
        const [a, b, c] = [
            createToolbox('t'),
            createToolbox('t'),
            createToolbox('t'),
        ];
        stackPanels([a, b, c]);
        a.active = 't';
        b.active = 't';
        c.active = 't';

        a.active = null;
        a.active = 't';

        expect([zOf(b), zOf(c), zOf(a)]).toEqual(['1', '2', '3']);
    });

    it('clears the z-index of a panel that is closed and ranks the others with no gap', () => {
        const [a, b, c] = [
            createToolbox('t'),
            createToolbox('t'),
            createToolbox('t'),
        ];
        stackPanels([a, b, c]);
        a.active = 't';
        b.active = 't';
        c.active = 't';

        b.active = null;

        expect(zOf(b)).toBe('');
        expect([zOf(a), zOf(c)]).toEqual(['1', '2']);
    });

    it('brings a toolbox to the front when it changes tool while it is open', () => {
        const [a, b] = [createToolbox('one', 'two'), createToolbox('t')];
        stackPanels([a, b]);
        a.active = 'one';
        b.active = 't';
        expect(zOf(a)).toBe('1');

        a.active = 'two';

        expect(zOf(b)).toBe('1');
        expect(zOf(a)).toBe('2');
    });

    it('follows a panel that the user closes, which the toolbox turns into toolchange', () => {
        const [a, b] = [createToolbox('t'), createToolbox('t')];
        stackPanels([a, b]);
        a.active = 't';
        b.active = 't';

        a.elems.panel.open = false;

        expect(a.active).toBeNull();
        expect(zOf(a)).toBe('');
        expect(zOf(b)).toBe('1');
    });

    it('ranks what is open when it is called, in the order it is given', () => {
        const [a, b, idle] = [
            createToolbox('t'),
            createToolbox('t'),
            createToolbox('t'),
        ];
        a.active = 't';
        b.active = 't';

        stackPanels([a, b, idle]);

        expect([zOf(a), zOf(b)]).toEqual(['1', '2']);
        expect(zOf(idle)).toBe('');
    });

    it('does not touch the toolbox, only its panel', () => {
        const toolbox = createToolbox('t');
        stackPanels([toolbox]);

        toolbox.active = 't';

        expect(toolbox.style.zIndex).toBe('');
        expect(toolbox.elems.toolbar.style.zIndex).toBe('');
    });

    describe('when a panel is pressed', () => {
        /** A press of the pointer on an element, which bubbles as the real one. */
        const press = (element: Element): void => {
            element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        };

        it('brings the panel of a toolbox to the front', () => {
            const [a, b, c] = [
                createToolbox('t'),
                createToolbox('t'),
                createToolbox('t'),
            ];
            stackPanels([a, b, c]);
            a.active = 't';
            b.active = 't';
            c.active = 't';

            press(a.elems.panel);

            expect([zOf(b), zOf(c), zOf(a)]).toEqual(['1', '2', '3']);
        });

        it('brings a panel to the front when what is pressed is inside it', () => {
            const [a, b] = [createToolbox('t'), createToolbox('t')];
            stackPanels([a, b]);
            a.active = 't';
            b.active = 't';

            press(a.elems.panel.elems.content);

            expect([zOf(b), zOf(a)]).toEqual(['1', '2']);
        });

        it('brings it to the front even if what is pressed stops the event', () => {
            const [a, b] = [createToolbox('t'), createToolbox('t')];
            stackPanels([a, b]);
            a.active = 't';
            b.active = 't';
            const inside = a.elems.panel.elems.content;
            inside.addEventListener('pointerdown', (event) =>
                event.stopPropagation()
            );

            press(inside);

            expect([zOf(b), zOf(a)]).toEqual(['1', '2']);
        });

        it('changes nothing for the panel that is already in front', () => {
            const [a, b] = [createToolbox('t'), createToolbox('t')];
            stackPanels([a, b]);
            a.active = 't';
            b.active = 't';

            press(b.elems.panel);

            expect([zOf(a), zOf(b)]).toEqual(['1', '2']);
        });

        it('does not stack a panel that is closed', () => {
            const toolbox = createToolbox('t');
            stackPanels([toolbox]);

            press(toolbox.elems.panel);

            expect(zOf(toolbox)).toBe('');
        });

        it('does not bring a panel to the front when another one is pressed', () => {
            const [a, b, c] = [
                createToolbox('t'),
                createToolbox('t'),
                createToolbox('t'),
            ];
            stackPanels([a, b, c]);
            a.active = 't';
            b.active = 't';
            c.active = 't';

            press(b.elems.panel);

            expect([zOf(a), zOf(c), zOf(b)]).toEqual(['1', '2', '3']);
        });
    });
});
