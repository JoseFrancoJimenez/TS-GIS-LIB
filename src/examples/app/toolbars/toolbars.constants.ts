import type { ExampleWidgets } from '../gis-application-example.types';
import type { ToolbarConfig } from '@/components/toolbar-builder';

/** The id of the tool that holds the search in its toolbar. */
const SEARCH_TOOL = 'search';

/** The id of the tool that holds the geometry tools in its toolbar. */
const GEOMETRY_TOOL = 'geometry';

/** The id of the tool that holds the table of contents in its toolbar. */
const TOC_TOOL = 'toc';

/** The id of the tool that holds the filter in its toolbar. */
const FILTER_TOOL = 'filter';

/**
 * The toolbars, one for each corner, as in the application this one follows.
 * The builder opens each panel on the side away from the corner it is in, and
 * lines it up with the bottom of the toolbar in the bottom corners, so it grows
 * upwards.
 *
 * The size each panel needs is not here but in `toolbars.css`, under
 * `.top-left-toolbox[active='...']` and the like (`classNames`): the lists can
 * grow, so they have a max height and scroll. The ones without one are limited
 * by the room the panel has.
 */
const TOOLBARS = {
    // The zoom control is above this toolbar, in the same corner.
    topLeft: {
        corner: 'topLeft',
        label: 'Map tools',
        classNames: ['top-left-toolbox'],
        items: [
            { id: 'home', type: 'widget', widget: 'home' },
            {
                id: SEARCH_TOOL,
                type: 'panel',
                widget: 'search',
                title: 'Location Search',
                icon: 'fa-solid fa-magnifying-glass',
            },
            {
                id: GEOMETRY_TOOL,
                type: 'panel',
                widget: 'geometry',
                title: 'Geometry tools',
                icon: 'fa-solid fa-draw-polygon',
            },
        ],
    },
    topRight: {
        corner: 'topRight',
        label: 'Layer tools',
        classNames: ['top-right-toolbox'],
        items: [
            {
                id: TOC_TOOL,
                type: 'panel',
                widget: 'toc',
                title: 'Table of contents',
                icon: 'fa-solid fa-layer-group',
            },
            {
                id: FILTER_TOOL,
                type: 'panel',
                widget: 'filter',
                title: 'Filter layers',
                icon: 'fa-solid fa-filter',
            },
        ],
    },
    bottomRight: {
        corner: 'bottomRight',
        label: 'Information',
        classNames: ['bottom-right-toolbox'],
        openPanel: 'legend',
        items: [
            {
                id: 'legend',
                type: 'panel',
                widget: 'legend',
                title: 'Legend',
                icon: 'fa-solid fa-list',
            },
        ],
    },
} satisfies Record<string, ToolbarConfig<ExampleWidgets>>;

export { TOOLBARS, SEARCH_TOOL, GEOMETRY_TOOL, TOC_TOOL, FILTER_TOOL };
