import CircleStyle from 'ol/style/Circle.js';
import Fill from 'ol/style/Fill.js';
import Stroke from 'ol/style/Stroke.js';
import Style from 'ol/style/Style.js';
import type { FeatureLike } from 'ol/Feature.js';
import type { BufferUnitOption } from './geometry-tools.types';
import type { BufferUnit } from '@/components/mapping';

/** What the geometry tools say. The texts of the app are in English. */
const TEXTS = {
    drawHeading: 'Draw',
    point: 'Point',
    polygon: 'Polygon',
    select: 'Select',
    undo: 'Undo',
    cancel: 'Cancel',
    remove: 'Delete selected',
    bufferHeading: 'Buffer',
    distance: 'Distance',
    unit: 'Unit',
    buffer: 'Buffer points',
    figuresHeading: 'Figures',
    merge: 'Merge',
    clear: 'Clear',
    /** What there is on the layer, and how much of it is selected. */
    summary: (points: number, polygons: number, selected: number): string => {
        if (points + polygons === 0) return 'Nothing is drawn yet.';

        const parts = [
            `${points} ${points === 1 ? 'point' : 'points'}`,
            `${polygons} ${polygons === 1 ? 'polygon' : 'polygons'}`,
        ];
        if (selected > 0) parts.push(`${selected} selected`);
        return parts.join(', ');
    },
    buffered: (count: number): string =>
        count === 1 ? 'One buffer was added.' : `${count} buffers were added.`,
    bufferFailed: (reason: string): string =>
        `The buffers could not be drawn: ${reason}`,
    merged: (count: number): string =>
        `The figures were merged into ${count} ${count === 1 ? 'figure' : 'figures'}.`,
    details: 'Details',
    /** What the user can do, one line each. */
    help: [
        'Point and Polygon — press one, then click on the map: a point is a click, a polygon is a click for each corner and a double click to finish it. Escape cancels a polygon that is not finished and Ctrl+Z takes its last corner off.',
        'Select — click the figures to select them (red), click one again to unselect it. Delete selected removes them.',
        'Buffer points — draws a polygon around each selected point, or around every point if none is selected, as far from it as the distance says.',
        'Merge — joins the polygons that touch or overlap into one (green); the buffers are polygons too, so they can be merged. Clear removes everything.',
    ],
} as const;

/** Icons of the buttons (Font Awesome, as in the panel's close button). */
const ICONS = {
    point: 'fa-solid fa-location-dot',
    polygon: 'fa-solid fa-draw-polygon',
    select: 'fa-solid fa-arrow-pointer',
    undo: 'fa-solid fa-rotate-left',
    cancel: 'fa-solid fa-ban',
    remove: 'fa-solid fa-trash',
    buffer: 'fa-solid fa-bullseye',
    merge: 'fa-solid fa-object-group',
    clear: 'fa-solid fa-eraser',
} as const;

/** The units of a buffer the user can pick from. */
const UNITS: BufferUnitOption[] = [
    { id: 'meters', label: 'Meters' },
    { id: 'kilometers', label: 'Kilometers' },
    { id: 'miles', label: 'Miles' },
    { id: 'nauticalmiles', label: 'Nautical miles' },
    { id: 'feet', label: 'Feet' },
];

/** What the distance and the unit are at the start. */
const DEFAULT_DISTANCE = 1;
const DEFAULT_UNIT: BufferUnit = 'kilometers';

/** The layer of the figures is over the layers of the map. */
const Z_INDEX = 1000;

/** The colour of what is drawn, of what a buffer draws, and of what a merge gives. */
const FIGURE_COLORS = {
    single: '#2563eb',
    buffer: '#ea580c',
    merged: '#16a34a',
} as const;

/** A figure of one colour: its outline, a faint fill and, for a point, a dot. */
const styleOf = (color: string): Style =>
    new Style({
        stroke: new Stroke({ color, width: 2 }),
        fill: new Fill({ color: `${color}33` }),
        image: new CircleStyle({
            radius: 6,
            fill: new Fill({ color }),
            stroke: new Stroke({ color: '#ffffff', width: 2 }),
        }),
    });

const FIGURE_STYLES: Record<keyof typeof FIGURE_COLORS, Style> = {
    single: styleOf(FIGURE_COLORS.single),
    buffer: styleOf(FIGURE_COLORS.buffer),
    merged: styleOf(FIGURE_COLORS.merged),
};

/** The style of a figure follows its `type` (see `DrawTools`): what is drawn, a buffer, or a merge. */
const figureStyle = (feature: FeatureLike): Style =>
    FIGURE_STYLES[feature.get('type') as keyof typeof FIGURE_COLORS] ??
    FIGURE_STYLES.single;

export {
    TEXTS,
    ICONS,
    UNITS,
    DEFAULT_DISTANCE,
    DEFAULT_UNIT,
    Z_INDEX,
    figureStyle,
};
