// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import type { ToolbarConfig } from '@/components/toolbar-builder';
import { Button } from '@/ui/buttons';
import { MapUIShell } from '@/ui/mapShell';
import { Panel } from '@/ui/panel';

const button = (title: string): Button => {
    const element = new Button();
    element.title = title;
    return element;
};

const createWidgets = () => ({
    home: button('Home'),
    layers: document.createElement('div'),
    legend: document.createElement('div'),
});

type Widgets = ReturnType<typeof createWidgets>;

const setup = () => {
    const shell = document.body.appendChild(new MapUIShell());
    const widgets = createWidgets();
    const builder = new ToolbarBuilder(shell, widgets);
    return { shell, widgets, builder };
};

const config = (
    overrides: Partial<ToolbarConfig<Widgets>> = {}
): ToolbarConfig<Widgets> => ({
    // On the shell by default: the toolbar renders once it is in the document.
    position: 'topLeft',
    items: [
        { id: 'home', type: 'widget', widget: 'home' },
        {
            id: 'layers',
            type: 'panel',
            widget: 'layers',
            title: 'Layers',
            icon: 'fa-solid fa-layer-group',
        },
        {
            id: 'legend',
            type: 'panel',
            widget: 'legend',
            title: 'Legend',
            icon: 'fa-solid fa-list',
        },
    ],
    ...overrides,
});

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

describe('ToolbarBuilder', () => {
    describe('build', () => {
        it('puts a widget item in the toolbar as it is', () => {
            const { builder, widgets } = setup();

            const { toolbar } = builder.build(config());

            expect(toolbar.elems.items.contains(widgets.home)).toBe(true);
        });

        it('gives a panel item a button and a panel with the widget', () => {
            const { builder, widgets } = setup();

            const { toolbar, panels, element } = builder.build(config());
            const layers = panels.get('layers') as Panel;

            expect(layers.label).toBe('Layers');
            expect(layers.elems.content.contains(widgets.layers)).toBe(true);
            // The button is in the toolbar; the panel is not.
            expect(toolbar.contains(layers)).toBe(false);
            expect(element.contains(layers)).toBe(true);
            expect(toolbar.querySelectorAll('button-component')).toHaveLength(
                3
            );
        });

        it('toggles the panel with its button', () => {
            const { builder } = setup();
            const { toolbar, panels } = builder.build(config());
            const layers = panels.get('layers') as Panel;
            const [, layersButton] = Array.from(
                toolbar.querySelectorAll<HTMLElement>('button-component')
            );

            layersButton.click();
            expect(layers.open).toBe(true);

            layersButton.click();
            expect(layers.open).toBe(false);
        });

        it('sets the orientation and the label of the toolbar', () => {
            const { builder } = setup();

            const { toolbar } = builder.build(
                config({ orientation: 'horizontal', label: 'Map tools' })
            );

            expect(toolbar.orientation).toBe('horizontal');
            expect(toolbar.elems.items.getAttribute('aria-label')).toBe(
                'Map tools'
            );
        });

        it('adds the classes to the box and to the panels', () => {
            const { builder } = setup();

            const { element, panels } = builder.build(
                config({
                    classNames: ['tools'],
                    panelClassNames: ['all-panels'],
                    items: [
                        {
                            id: 'layers',
                            type: 'panel',
                            widget: 'layers',
                            title: 'Layers',
                            icon: 'fa-solid fa-layer-group',
                            panelClassNames: ['layers-panel'],
                        },
                    ],
                })
            );

            expect(element.classList.contains('toolbar-panels')).toBe(true);
            expect(element.classList.contains('tools')).toBe(true);
            const layers = panels.get('layers') as Panel;
            expect(layers.classList.contains('toolbar-panels__panel')).toBe(
                true
            );
            expect(layers.classList.contains('all-panels')).toBe(true);
            expect(layers.classList.contains('layers-panel')).toBe(true);
        });

        it('leaves out an item whose widget does not exist, with a warning', () => {
            const { builder } = setup();
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const { panels } = builder.build({
                items: [
                    {
                        id: 'missing',
                        type: 'panel',
                        // The type allows only known names; this is a typo.
                        widget: 'nothing' as 'layers',
                        title: 'Missing',
                        icon: 'fa-solid fa-xmark',
                    },
                ],
            });

            expect(panels.size).toBe(0);
            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("'nothing'")
            );
        });
    });

    describe('position', () => {
        it('adds the box to the corner of the shell', () => {
            const { builder, shell } = setup();

            const { element } = builder.build(config({ position: 'topRight' }));

            expect(shell.elems.topRight.contains(element)).toBe(true);
        });

        it('does not add it anywhere without a position', () => {
            const { builder, shell } = setup();

            const { element } = builder.build(config({ position: undefined }));

            expect(shell.contains(element)).toBe(false);
            expect(element.isConnected).toBe(false);
        });

        it.each([
            ['topLeft', 'vertical', 'right', 'start'],
            ['bottomLeft', 'vertical', 'right', 'start'],
            ['topRight', 'vertical', 'left', 'end'],
            ['bottomRight', 'vertical', 'left', 'end'],
            ['topRight', 'horizontal', 'below', 'end'],
            ['bottomLeft', 'horizontal', 'above', 'start'],
        ] as const)(
            'opens the panels away from the side of %s (%s): %s',
            (position, orientation, placement, align) => {
                const { builder } = setup();

                const { element } = builder.build(
                    config({ position, orientation })
                );

                expect(element.dataset.panelPlacement).toBe(placement);
                expect(element.dataset.panelAlign).toBe(align);
            }
        );

        it('lets the config choose the side', () => {
            const { builder } = setup();

            const { element } = builder.build(
                config({ position: 'topRight', panelPlacement: 'below' })
            );

            expect(element.dataset.panelPlacement).toBe('below');
        });
    });

    describe('panels', () => {
        it('opens the panel named by openPanel', () => {
            const { builder } = setup();

            const { panels } = builder.build(config({ openPanel: 'legend' }));

            expect((panels.get('legend') as Panel).open).toBe(true);
            expect((panels.get('layers') as Panel).open).toBe(false);
        });

        it('warns about an openPanel that is not a panel item', () => {
            const { builder } = setup();
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            builder.build(config({ openPanel: 'home' }));

            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("'home'")
            );
        });

        it('closes the other panels of the toolbar when one opens', () => {
            const { builder } = setup();
            const { panels } = builder.build(config({ openPanel: 'layers' }));
            const layers = panels.get('layers') as Panel;
            const legend = panels.get('legend') as Panel;

            legend.open = true;

            expect(legend.open).toBe(true);
            expect(layers.open).toBe(false);
        });

        it('lets the panels of different toolbars stay open together', () => {
            const widgets = {
                ...createWidgets(),
                search: document.createElement('div'),
            };
            const shell = document.body.appendChild(new MapUIShell());
            const builder = new ToolbarBuilder(shell, widgets);

            const left = builder.build({
                items: [
                    {
                        id: 'layers',
                        type: 'panel',
                        widget: 'layers',
                        title: 'Layers',
                        icon: 'fa-solid fa-layer-group',
                    },
                ],
            });
            const right = builder.build({
                items: [
                    {
                        id: 'search',
                        type: 'panel',
                        widget: 'search',
                        title: 'Search',
                        icon: 'fa-solid fa-magnifying-glass',
                    },
                ],
            });

            (left.panels.get('layers') as Panel).open = true;
            (right.panels.get('search') as Panel).open = true;

            expect((left.panels.get('layers') as Panel).open).toBe(true);
        });

        it('does not touch a panel nested in a widget', () => {
            const { builder, widgets } = setup();
            const nested = new Panel();
            nested.open = true;
            widgets.layers.append(nested);
            const { panels } = builder.build(config());

            (panels.get('legend') as Panel).open = true;

            expect(nested.open).toBe(true);
        });

        it('finds a panel by its id through the builder', () => {
            const { builder } = setup();
            const { panels } = builder.build(config());

            expect(builder.getPanel('layers')).toBe(panels.get('layers'));
            expect(builder.getPanel('nothing')).toBeUndefined();
        });
    });

    describe('buildMany', () => {
        it('builds each config, in order, under its key', () => {
            const widgets = {
                ...createWidgets(),
                zoom: button('Zoom'),
            };
            const shell = document.body.appendChild(new MapUIShell());
            const builder = new ToolbarBuilder(shell, widgets);

            const built = builder.buildMany({
                tools: {
                    position: 'topRight',
                    items: [{ id: 'zoom', type: 'widget', widget: 'zoom' }],
                },
                panels: {
                    position: 'topRight',
                    items: [{ id: 'home', type: 'widget', widget: 'home' }],
                },
            });

            expect(Object.keys(built)).toEqual(['tools', 'panels']);
            expect([...shell.elems.topRight.children]).toEqual([
                built.tools.element,
                built.panels.element,
            ]);
        });
    });
});
