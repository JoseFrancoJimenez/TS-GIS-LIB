// What the map code uses of OpenLayers, in one place.

// Core
export { default as Map } from 'ol/Map.js';
export { default as View } from 'ol/View.js';

// Layers
export { default as TileLayer } from 'ol/layer/Tile.js';
export { default as VectorLayer } from 'ol/layer/Vector.js';
export { default as Layer } from 'ol/layer/Layer.js';
export type { Options as VectorLayerOptions } from 'ol/layer/Vector.js';

// Sources
export { default as OSM } from 'ol/source/OSM.js';
export { default as VectorSource } from 'ol/source/Vector.js';

// Formats
export { default as GeoJSON } from 'ol/format/GeoJSON.js';

// Geometries
export { default as Point } from 'ol/geom/Point.js';
export { default as Geometry } from 'ol/geom/Geometry';
export { default as Feature } from 'ol/Feature.js';
export { default as LineString } from 'ol/geom/LineString.js';
export { default as Polygon, fromCircle } from 'ol/geom/Polygon.js';
export { default as Circle } from 'ol/geom/Circle.js';
export { default as MultiPoint } from 'ol/geom/MultiPoint.js';
export { default as MultiLineString } from 'ol/geom/MultiLineString.js';
export { default as MultiPolygon } from 'ol/geom/MultiPolygon.js';
export { default as GeometryCollection } from 'ol/geom/GeometryCollection.js';

export { default as Draw } from 'ol/interaction/Draw';
export type { DrawEvent } from 'ol/interaction/Draw.js';

// Styles
export { default as Style } from 'ol/style/Style.js';
export { default as Stroke } from 'ol/style/Stroke.js';
export { default as Fill } from 'ol/style/Fill.js';
export { default as CircleStyle } from 'ol/style/Circle.js';
export { default as RegularShape } from 'ol/style/RegularShape.js';
export { default as Icon } from 'ol/style/Icon.js';

// Controls
export { defaults as defaultControls } from 'ol/control/defaults.js';
export { default as Attribution } from 'ol/control/Attribution.js';
export { default as ScaleLine } from 'ol/control/ScaleLine.js';
export { default as ZoomSlider } from 'ol/control/ZoomSlider.js';

// Utilities
export { fromLonLat, toLonLat, transformExtent } from 'ol/proj';
export { unByKey } from 'ol/Observable.js';
export { getUid } from 'ol/util.js';

// Types
export type { default as BaseLayer } from 'ol/layer/Base.js';
export type { EventsKey } from 'ol/events.js';
export type { Extent } from 'ol/extent.js';
export type { StyleLike, StyleFunction } from 'ol/style/Style.js';
export type { FeatureLike } from 'ol/Feature.js';
export type { default as Projection } from 'ol/proj/Projection.js';
export type { ProjectionLike } from 'ol/proj.js';
export type { default as MapBrowserEvent } from 'ol/MapBrowserEvent.js';
export type { Pixel } from 'ol/pixel.js';
