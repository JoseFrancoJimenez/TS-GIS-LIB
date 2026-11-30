import type { LibMap } from '@/components/mapping/map.types';
import type { ToolbarConfig } from '@/components/toolbar-builder';
import { createSearch, SEARCH_TOOL } from './location-search';
import { createLayersToc } from './layers-toc';
import { createMapButtons } from './map-buttons';
import { createHelpContent, createLayersList } from './panel-contents';
import type { ClicksList } from './panel-contents';

/**
 * The elements the toolbars hold, by name. Each one is used once, so the
 * toolbars of the bottom corners have a help and a list of their own.
 */
const createToolbarWidgets = (map: LibMap, clicks: ClicksList) => ({
    ...createMapButtons(map),
    search: createSearch(),
    help: createHelpContent(),
    clicks: clicks.element,
    layers: createLayersToc(map),
    legend: createHelpContent(),
    longLeft: createLayersList(),
    info: createHelpContent(),
    longRight: createLayersList(),
});

type ToolbarWidgets = ReturnType<typeof createToolbarWidgets>;

/**
 * The toolbars. The builder opens each panel on the side away from the corner
 * it is in, and lines it up with the bottom of the toolbar in the bottom
 * corners, so it grows upwards.
 *
 * The size each panel needs is not here but in `panel-contents.css`, under
 * `.map-toolbox[active='...']` and `.corner-toolbox-right[active='...']`: the
 * clicks and the long lists can grow, so they have a max height and scroll.
 * The ones without one are limited by the room the panel has.
 */
const TOOLBARS = {
    // The buttons that move the map: they open no panel.
    mapTools: {
        position: 'topRight',
        label: 'Map tools',
        items: [
            { id: 'home', type: 'widget', widget: 'home' },
            { id: 'ottawa', type: 'widget', widget: 'ottawa' },
            { id: 'vancouver', type: 'widget', widget: 'vancouver' },
        ],
    },
    // The search of places, help, the clicks and a long list in one panel.
    panels: {
        position: 'topRight',
        label: 'Panels',
        classNames: ['map-toolbox'],
        items: [
            {
                id: SEARCH_TOOL,
                type: 'panel',
                widget: 'search',
                title: 'Search a place',
                icon: 'fa-solid fa-magnifying-glass',
            },
            {
                id: 'help',
                type: 'panel',
                widget: 'help',
                title: 'Help',
                icon: 'fa-solid fa-circle-info',
            },
            {
                id: 'clicks',
                type: 'panel',
                widget: 'clicks',
                title: 'Clicks',
                icon: 'fa-solid fa-clock-rotate-left',
            },
            {
                id: 'layers',
                type: 'panel',
                widget: 'layers',
                title: 'Layers',
                icon: 'fa-solid fa-layer-group',
            },
        ],
    },
    bottomLeft: {
        position: 'bottomLeft',
        label: 'Bottom left tools',
        items: [
            {
                id: 'legend',
                type: 'panel',
                widget: 'legend',
                title: 'Legend (short)',
                icon: 'fa-solid fa-list',
            },
            {
                id: 'long-left',
                type: 'panel',
                widget: 'longLeft',
                title: 'Long list',
                icon: 'fa-solid fa-layer-group',
            },
        ],
    },
    bottomRight: {
        position: 'bottomRight',
        label: 'Bottom right tools',
        classNames: ['corner-toolbox-right'],
        items: [
            {
                id: 'info',
                type: 'panel',
                widget: 'info',
                title: 'Info (short)',
                icon: 'fa-solid fa-circle-info',
            },
            {
                id: 'long-right',
                type: 'panel',
                widget: 'longRight',
                title: 'Long list',
                icon: 'fa-solid fa-table-list',
            },
        ],
    },
} satisfies Record<string, ToolbarConfig<ToolbarWidgets>>;

export { createToolbarWidgets, TOOLBARS };
