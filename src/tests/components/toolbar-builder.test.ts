// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import type {
    PanelItemConfig,
    ToolbarConfig,
} from '@/components/toolbar-builder';
import { Button, ToggleButton } from '@/ui/buttons';
import type { Toolbox } from '@/ui/toolbox';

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

/** Puts a toolbox in the page, as the application does: it renders there. */
const place = (toolbox: Toolbox): Toolbox => document.body.appendChild(toolbox);

const setup = () => {
    const widgets = createWidgets();
    const builder = new ToolbarBuilder(widgets);
    /** Builds a toolbar and puts it in the page. */
    const build = (toolbarConfig: ToolbarConfig<Widgets> = config()) => {
        const built = builder.build(toolbarConfig);
        place(built.toolbox);
        return built;
    };
    return { widgets, builder, build };
};

const config = (
    overrides: Partial<ToolbarConfig<Widgets>> = {}
): ToolbarConfig<Widgets> => ({
    corner: 'topLeft',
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
            const { build, widgets } = setup();

            const { toolbox } = build();

            expect(
                toolbox.elems.toolbar.elems.items.contains(widgets.home)
            ).toBe(true);
        });

        it('gives a panel item a toggle button and the widget as the content of the panel', () => {
            const { build, widgets } = setup();

            const { toolbox } = build();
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
            const { build } = setup();
            const { toolbox } = build();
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
            const { build, widgets } = setup();
            const onClick = vi.fn();
            widgets.home.addEventListener('click', onClick);
            const { toolbox } = build();

            widgets.home.click();

            expect(onClick).toHaveBeenCalledTimes(1);
            expect(toolbox.active).toBeNull();
            expect(toolbox.elems.panel.open).toBe(false);
        });

        it('sets the orientation and the label of the toolbar', () => {
            const { build } = setup();

            const { toolbox } = build(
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
            const { build } = setup();

            const { toolbox } = build(
                config({ classNames: ['tools', 'right-tools'] })
            );

            expect(toolbox.classList.contains('toolbox-component')).toBe(true);
            expect(toolbox.classList.contains('tools')).toBe(true);
            expect(toolbox.classList.contains('right-tools')).toBe(true);
        });

        it('leaves out an item whose widget does not exist, with a warning', () => {
            const { build } = setup();
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const { toolbox } = build({
                corner: 'topLeft',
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

            expect(
                toolbox.elems.toolbar.querySelectorAll(
                    'toggle-button-component'
                )
            ).toHaveLength(0);
            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("'nothing'")
            );
        });

        it('does not put the toolbox in the page or in the map: that is up to the page', () => {
            const { builder } = setup();

            const { toolbox } = builder.build(config({ corner: 'topRight' }));

            expect(toolbox.isConnected).toBe(false);
        });
    });

    describe('corner', () => {
        it.each([
            ['topLeft', 'vertical', 'right', 'start'],
            ['bottomLeft', 'vertical', 'right', 'end'],
            ['topRight', 'vertical', 'left', 'start'],
            ['bottomRight', 'vertical', 'left', 'end'],
            ['topRight', 'horizontal', 'below', 'end'],
            ['bottomLeft', 'horizontal', 'above', 'start'],
        ] as const)(
            'opens the panel away from the side of %s (%s): %s, lined up at the %s',
            (corner, orientation, placement, alignment) => {
                const { builder } = setup();

                const { toolbox } = builder.build(
                    config({ corner, orientation })
                );

                expect(toolbox.placement).toBe(placement);
                expect(toolbox.alignment).toBe(alignment);
            }
        );

        it('lets the config choose the side, and lines the panel up for it', () => {
            const { builder } = setup();

            const { toolbox } = builder.build(
                config({ corner: 'topRight', panelPlacement: 'below' })
            );

            expect(toolbox.placement).toBe('below');
            expect(toolbox.alignment).toBe('end');
        });
    });

    describe('panels', () => {
        it('opens the panel named by openPanel', () => {
            const { build, widgets } = setup();

            const { toolbox } = build(config({ openPanel: 'legend' }));

            expect(toolbox.active).toBe('legend');
            expect(toolbox.elems.panel.open).toBe(true);
            expect(toolbox.elems.panel.label).toBe('Legend');
            expect(widgets.legend.closest('.toolbox__tool')).toHaveProperty(
                'hidden',
                false
            );
        });

        it('warns about an openPanel that is not a panel item', () => {
            const { build } = setup();
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const { toolbox } = build(config({ openPanel: 'home' }));

            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("'home'")
            );
            expect(toolbox.active).toBeNull();
        });

        it('presses the button of the open tool and releases the others', () => {
            const { build } = setup();
            const { toolbox } = build(config({ openPanel: 'layers' }));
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
            const { build } = setup();
            const { toolbox } = build(config({ openPanel: 'layers' }));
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
            const builder = new ToolbarBuilder(widgets);

            const left = builder.build({
                corner: 'topLeft',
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
                corner: 'topRight',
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
            place(left.toolbox);
            place(right.toolbox);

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
            const builder = new ToolbarBuilder(widgets);

            const built = builder.buildMany({
                tools: {
                    corner: 'topRight',
                    items: [{ id: 'zoom', type: 'widget', widget: 'zoom' }],
                },
                panels: {
                    corner: 'topRight',
                    items: [{ id: 'home', type: 'widget', widget: 'home' }],
                },
            });

            expect(Object.keys(built)).toEqual(['tools', 'panels']);
            expect(built.tools.toolbox).not.toBe(built.panels.toolbox);
            expect(built.tools.toolbox.isConnected).toBe(false);
        });
    });

    describe('extending it', () => {
        it('lets a subclass make the toolbox of a toolbar', () => {
            class Marked extends ToolbarBuilder<Widgets> {
                protected override createToolbox(
                    toolbarConfig: ToolbarConfig<Widgets>
                ): Toolbox {
                    const toolbox = super.createToolbox(toolbarConfig);
                    toolbox.dataset.made = 'by-subclass';
                    return toolbox;
                }
            }

            const { toolbox } = new Marked(createWidgets()).build(config());

            expect(toolbox.dataset.made).toBe('by-subclass');
            // Everything else is the builder's own.
            expect(toolbox.placement).toBe('right');
        });

        it('lets a subclass make the button of a panel item, which is still pressed with its panel', () => {
            class Tagged extends ToolbarBuilder<Widgets> {
                protected override createPanelButton(
                    item: PanelItemConfig<Widgets>
                ): ToggleButton {
                    const made = super.createPanelButton(item);
                    made.dataset.tool = item.id;
                    return made;
                }
            }

            const { toolbox } = new Tagged(createWidgets()).build(
                config({ openPanel: 'layers' })
            );
            place(toolbox);
            const layers = toolbox.elems.toolbar.querySelector<HTMLElement>(
                '[data-tool="layers"]'
            );

            expect(layers).not.toBeNull();
            expect(layers?.hasAttribute('pressed')).toBe(true);
        });
    });
});
