import CircleStyle from 'ol/style/Circle.js';
import Fill from 'ol/style/Fill.js';
import Stroke from 'ol/style/Stroke.js';
import Style from 'ol/style/Style.js';
import type { FeatureLike } from 'ol/Feature.js';
import type { BufferUnit, BufferUnitOption } from './area-of-interest.types';

/** What the area of interest says. The texts of the app are in English. */
const TEXTS = {
    intro: 'Select an area of interest. Click Apply to finalize the selection.',
    details: 'More details',
    drawCaption: 'Draw an area of interest',
    shapeLegend: 'Area shape',
    polygon: 'Polygon',
    circle: 'Circle',
    buffer: 'Buffer',
    distance: 'Distance',
    unit: 'Unit',
    selectCaption: 'Select an area of interest to delete',
    bufferCaption: 'Buffer an area of interest',
    applyCaption: 'Apply an area of interest',
    undo: 'Undo',
    select: 'Select',
    remove: 'Delete',
    bufferSelected: 'Buffer selected',
    apply: 'Apply',
    clear: 'Clear',
    /** What the line under the buttons says: whether an area is applied. */
    applied: 'Area of interest applied.',
    none: 'No area of interest selected.',
    /** What the line says when a buffer could not be drawn: the reason, and the whole line. */
    badDistance: 'the distance must be greater than zero.',
    noArea: 'there is no area around it.',
    bufferFailed: (reason: string): string =>
        `The buffer could not be drawn: ${reason}`,
    /** What the user can do, one line each. */
    help: [
        'Selecting new areas of interest and pressing Apply will replace the area that was applied before.',
        'You can draw a polygon, a circle or a buffer. A polygon is a click for each corner and a double click to finish it; a circle is a click at its center and another one at its edge.',
        'Buffer: click a point on the map to draw the area around it, as far from the point as the distance says, in the unit you pick.',
        'Buffer selected: makes the selected areas the area around them, as far from them as the distance says. An applied area that is buffered updates the area of interest.',
        'Undo: removes the last point of the shape you are drawing. It is available after you place a point.',
        'Select: enters selection mode. Click the areas on the map to select or deselect them for removal.',
        'Delete: removes the selected areas from the map. If an applied area is removed, the area of interest is updated.',
        'Apply: finalizes the areas you drew and sets the area of interest. Applying new areas replaces the previous one.',
        'Clear: cancels the current drawing and removes all drawn and applied areas.',
    ],
} as const;

/** The layer of the areas is over the layers of the map. */
const Z_INDEX = 1000;

/** The units a buffer distance can be picked in. */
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

/** A shape that is being drawn, or was drawn and is not applied: dashed blue. */
const PREVIEW_STYLE = new Style({
    stroke: new Stroke({
        color: 'rgb(59 130 246 / 0.9)',
        width: 2,
        lineDash: [10, 10],
    }),
    fill: new Fill({ color: 'rgb(59 130 246 / 0.12)' }),
    image: new CircleStyle({
        radius: 6,
        fill: new Fill({ color: 'rgb(191 219 254 / 0.65)' }),
        stroke: new Stroke({ color: 'rgb(30 64 175 / 0.9)', width: 1 }),
    }),
});

/** An area that is applied: yellow. */
const READY_STYLE = new Style({
    stroke: new Stroke({ color: 'rgb(15 23 42 / 0.55)', width: 2 }),
    fill: new Fill({ color: 'rgba(238, 255, 0, 0.25)' }),
    image: new CircleStyle({
        radius: 6,
        fill: new Fill({ color: 'rgba(238, 255, 0, 0.25)' }),
        stroke: new Stroke({ color: 'rgb(15 23 42 / 0.55)', width: 1 }),
    }),
});

/** An area that is selected, to be deleted: red. */
const SELECT_STYLE = new Style({
    stroke: new Stroke({ color: 'rgb(220 38 38 / 0.9)', width: 2 }),
    fill: new Fill({ color: 'rgb(220 38 38 / 0.25)' }),
    image: new CircleStyle({
        radius: 6,
        fill: new Fill({ color: 'rgb(220 38 38 / 0.25)' }),
        stroke: new Stroke({ color: 'rgb(220 38 38 / 0.9)', width: 2 }),
    }),
});

/** The style of an area follows its `type` (see `DrawTools`): `'single'` is drawn, `'merged'` is applied. */
const figureStyle = (feature: FeatureLike): Style =>
    feature.get('type') === 'merged' ? READY_STYLE : PREVIEW_STYLE;

export {
    TEXTS,
    UNITS,
    DEFAULT_DISTANCE,
    DEFAULT_UNIT,
    Z_INDEX,
    SELECT_STYLE,
    figureStyle,
};
