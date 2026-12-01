import type { ElemsRecord } from '@/components';

/** What the scale line says distances in. */
type ScaleLineUnits = 'metric' | 'imperial' | 'us' | 'nautical';

/** What the scale line draws: a bar of `width` pixels that stands for `label`. */
interface Scale {
    /** The width of the bar, in pixels. */
    width: number;
    /** The distance the bar stands for, with its unit: "500 m". */
    label: string;
}

/** A unit a distance is said in, and from how long a distance it is used. */
interface UnitStep {
    suffix: string;
    /** How many metres one of it is. */
    metres: number;
    /** The shortest distance, in metres, that is said in this unit. */
    from: number;
}

/**
 * DOM elements managed by the ScaleLine component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface ScaleLineElements extends ElemsRecord {
    bar: HTMLElement;
    label: HTMLElement;
}

export type { ScaleLineUnits, Scale, UnitStep, ScaleLineElements };
