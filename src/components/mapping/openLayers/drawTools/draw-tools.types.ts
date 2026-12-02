import type * as OL from '../ol-imports';

/** Geometry types accepted by DrawTools. */
type GeometryTypeName =
    | 'Point'
    | 'LineString'
    | 'Polygon'
    | 'Circle'
    | 'MultiPoint'
    | 'MultiLineString'
    | 'MultiPolygon'
    | 'GeometryCollection';

/**
 * What a figure on the layer is, as its `type` attribute says: `'single'` is a
 * finished figure (drawn, or added by hand), `'merged'` is the result of `merge()`.
 */
type FigureType = 'single' | 'merged';

type DrawToolsOptions = {
    /** Style of this instance's layer. Can be replaced later with the `style` setter. */
    style?: OL.StyleLike;
    /** Style applied to selected features. Defaults to a transparent red with a solid border. */
    selectStyle?: OL.StyleLike;
    zIndex?: number;
};

/** Events emitted by `DrawTools`. */
type DrawToolsEvents = {
    changed: { type: string };
    drawstart: { feature: OL.Feature };
    drawabort: Record<string, never>;
    drawend: { feature: OL.Feature };
    delete: { feature: OL.Feature };
    select: { features: OL.Feature[] };
};

export type { FigureType, GeometryTypeName, DrawToolsOptions, DrawToolsEvents };
