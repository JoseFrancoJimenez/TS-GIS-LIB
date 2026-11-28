// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import type { ToolbarConfig } from '@/components/toolbar-builder';
import { Button } from '@/ui/buttons';
import { MapUIShell } from '@/ui/mapShell';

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
    // On the shell by default: the toolbox renders once it is in the document.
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

            const { toolbox } = builder.build(config());

            expect(
                toolbox.elems.toolbar.elems.items.contains(widgets.home)
            ).toBe(true);
        });

        it('gives a panel item a toggle button and the widget as the content of the panel', () => {
            const { builder, widgets } = setup();

            const { toolbox } = builder.build(config());
            const { toolbar, panel } = toolbox.elems;

            expect(panel.elems.content.contains(widgets.layers)).toBe(true);
            // The buttons are in the toolbar; the panel is not.
            expect(toolbar.contains(panel)).toBe(false);
            expect(
                toolbar.querySelectorAll('toggle-button-component')
            ).toHaveLength(2);
            expect(
                toolbar
                    .querySelector('toggle-button-component')
                    ?.getAttribute('title')
            ).toBe('Layers');
        });

        it('opens the panel with its button, titled as the item, and closes it with the same button', () => {
            const { builder } = setup();
            const { toolbox } = builder.build(config());
            const [layersButton] = Array.from(
                toolbox.elems.toolbar.querySelectorAll<HTMLElement>(
                    'toggle-button-component'
                )
            );

            layersButton.click();
            expect(toolbox.active).toBe('layers');
            expect(toolbox.elems.panel.open).toBe(true);
            expect(toolbox.elems.panel.label).toBe('Layers');

            layersButton.click();
            expect(toolbox.active).toBeNull();
            expect(toolbox.elems.panel.open).toBe(false);
        });

        it('leaves a widget item to whoever made it: it opens no panel', () => {
            const { builder, widgets } = setup();
            const onClick = vi.fn();
            widgets.home.addEventListener('click', onClick);
            const { toolbox } = builder.build(config());

            widgets.home.click();

            expect(onClick).toHaveBeenCalledTimes(1);
            expect(toolbox.active).toBeNull();
            expect(toolbox.elems.panel.open).toBe(false);
        });

        it('sets the orientation and the label of the toolbar', () => {
            const { builder } = setup();

            const { toolbox } = builder.build(
                config({ orientation: 'horizontal', label: 'Map tools' })
            );
            const { toolbar } = toolbox.elems;

            expect(toolbox.orientation).toBe('horizontal');
            expect(toolbar.orientation).toBe('horizontal');
            expect(toolbar.elems.items.getAttribute('aria-label')).toBe(
                'Map tools'
            );
        });

        it('adds the classes to the toolbox', () => {
            const { builder } = setup();

            const { toolbox } = builder.build(
                config({ classNames: ['tools', 'right-tools'] })
            );

            expect(toolbox.classList.contains('toolbox-component')).toBe(true);
            expect(toolbox.classList.contains('tools')).toBe(true);
            expect(toolbox.classList.contains('right-tools')).toBe(true);
        });

        it('leaves out an item whose widget does not exist, with a warning', () => {
            const { builder, shell } = setup();
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const { toolbox } = builder.build({
                position: 'topLeft',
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

            expect(shell.contains(toolbox)).toBe(true);
            expect(
                toolbox.elems.toolbar.querySelectorAll(
                    'toggle-button-component'
                )
            ).toHaveLength(0);
            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("'nothing'")
            );
        });
    });

    describe('position', () => {
        it('adds the toolbox to the corner of the shell', () => {
            const { builder, shell } = setup();

            const { toolbox } = builder.build(config({ position: 'topRight' }));

            expect(shell.elems.topRight.contains(toolbox)).toBe(true);
        });

        it('does not add it anywhere without a position', () => {
            const { builder, shell } = setup();

            const { toolbox } = builder.build(config({ position: undefined }));

            expect(shell.contains(toolbox)).toBe(false);
            expect(toolbox.isConnected).toBe(false);
        });

        it.each([
            ['topLeft', 'vertical', 'right', 'start'],
            ['bottomLeft', 'vertical', 'right', 'end'],
            ['topRight', 'vertical', 'left', 'start'],
            ['bottomRight', 'vertical', 'left', 'end'],
            ['topRight', 'horizontal', 'below', 'end'],
            ['bottomLeft', 'horizontal', 'above', 'start'],
        ] as const)(
            'opens the panel away from the side of %s (%s): %s, lined up at the %s',
            (position, orientation, placement, alignment) => {
                const { builder } = setup();

                const { toolbox } = builder.build(
                    config({ position, orientation })
                );

                expect(toolbox.placement).toBe(placement);
                expect(toolbox.alignment).toBe(alignment);
            }
        );

        it('lets the config choose the side, and lines the panel up for it', () => {
            const { builder } = setup();

            const { toolbox } = builder.build(
                config({ position: 'topRight', panelPlacement: 'below' })
            );

            expect(toolbox.placement).toBe('below');
            expect(toolbox.alignment).toBe('end');
        });
    });

    describe('panels', () => {
        it('opens the panel named by openPanel', () => {
            const { builder, widgets } = setup();

            const { toolbox } = builder.build(config({ openPanel: 'legend' }));

            expect(toolbox.active).toBe('legend');
            expect(toolbox.elems.panel.open).toBe(true);
            expect(toolbox.elems.panel.label).toBe('Legend');
            expect(widgets.legend.closest('.toolbox__tool')).toHaveProperty(
                'hidden',
                false
            );
        });

        it('warns about an openPanel that is not a panel item', () => {
            const { builder } = setup();
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const { toolbox } = builder.build(config({ openPanel: 'home' }));

            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("'home'")
            );
            expect(toolbox.active).toBeNull();
        });

        it('presses the button of the open tool and releases the others', () => {
            const { builder } = setup();
            const { toolbox } = builder.build(config({ openPanel: 'layers' }));
            const [layers, legend] = Array.from(
                toolbox.elems.toolbar.querySelectorAll<HTMLElement>(
                    'toggle-button-component'
                )
            );
            const pressed = () => [
                layers.hasAttribute('pressed'),
                legend.hasAttribute('pressed'),
            ];
            expect(pressed()).toEqual([true, false]);

            // Another tool opens: the button flips itself, the builder fixes the rest.
            legend.click();
            expect(pressed()).toEqual([false, true]);

            // The tool is closed some other way than its own button.
            toolbox.elems.panel.elems.close.click();
            expect(pressed()).toEqual([false, false]);

            toolbox.active = 'layers';
            expect(pressed()).toEqual([true, false]);
        });

        it('shows one panel at a time in a toolbar', () => {
            const { builder } = setup();
            const { toolbox } = builder.build(config({ openPanel: 'layers' }));
            const [, legendButton] = Array.from(
                toolbox.elems.toolbar.querySelectorAll<HTMLElement>(
                    'toggle-button-component'
                )
            );

            legendButton.click();

            expect(toolbox.active).toBe('legend');
            expect(toolbox.elems.panel.label).toBe('Legend');
        });

        it('lets the panels of different toolbars stay open together', () => {
            const widgets = {
                ...createWidgets(),
                search: document.createElement('div'),
            };
            const shell = document.body.appendChild(new MapUIShell());
            const builder = new ToolbarBuilder(shell, widgets);

            const left = builder.build({
                position: 'topLeft',
                openPanel: 'layers',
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
                position: 'topRight',
                openPanel: 'search',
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

            expect(left.toolbox.elems.panel.open).toBe(true);
            expect(right.toolbox.elems.panel.open).toBe(true);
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
                built.tools.toolbox,
                built.panels.toolbox,
            ]);
        });
    });
});
