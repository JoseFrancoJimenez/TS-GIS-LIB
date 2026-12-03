import type { LayersFilterItem } from '@/widgets/layersFilter';

/**
 * What can be filtered. Each item has an `id`, a `label` and the range of its
 * number (`min`, `max`); `step`, `unit`, `colors` (the track of the slider) and
 * `thumbs` (which thumbs the slider has) are optional.
 */
const ITEMS: LayersFilterItem[] = [
    {
        id: 'earthquakes',
        label: 'Earthquakes',
        min: 0,
        max: 8,
        step: 0.1,
        unit: 'magnitude',
        colors: ['#ffe08a', '#f08c00', '#c92a2a'],
    },
    {
        id: 'fires',
        label: 'Fires',
        min: 0,
        max: 1000,
        step: 10,
        unit: 'ha',
        thumbs: 'upper',
        colors: ['#fff3bf', '#e8590c', '#7d1d1d'],
    },
    {
        id: 'storms',
        label: 'Storms',
        min: 0,
        max: 100,
        thumbs: 'lower',
    },
];

export { ITEMS };
