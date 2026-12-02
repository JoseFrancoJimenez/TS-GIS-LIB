import * as OL from '../ol-imports';

/** Default style applied to selected features, ready for `deleteSelected()`. */
const DEFAULT_SELECT_STYLE = new OL.Style({
    stroke: new OL.Stroke({ color: '#dc2626', width: 2 }),
    fill: new OL.Fill({ color: 'rgba(220, 38, 38, 0.3)' }),
    image: new OL.CircleStyle({
        radius: 7,
        stroke: new OL.Stroke({ color: '#dc2626', width: 2 }),
        fill: new OL.Fill({ color: 'rgba(220, 38, 38, 0.3)' }),
    }),
});

export { DEFAULT_SELECT_STYLE };
