import type { ScaleLineUnits, UnitStep } from './scale-line.types';
import { nauticalMilesToKilometres } from '@/utils/core';

const tagName = 'scale-line-component';

const CSS_CLASSES = {
    root: 'scale-line-component',
    bar: 'scale-line__bar',
    label: 'scale-line__label',
} as const;

/** What the scale line uses when the page does not set it. */
const DEFAULTS = {
    units: 'metric',
    /** The least width of the bar, in pixels. */
    minWidth: 64,
} as const satisfies { units: ScaleLineUnits; minWidth: number };

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['units', 'min-width', 'max-width'] as const;

const METRES_PER_KILOMETRE = 1000;

/**
 * The units of each system, from the smallest. A distance is said in the last
 * one whose `from` it reaches: 500 m, but 1.5 km.
 */
const UNIT_STEPS: Record<ScaleLineUnits, readonly UnitStep[]> = {
    metric: [
        { suffix: 'nm', metres: 1e-9, from: 0 },
        { suffix: 'μm', metres: 1e-6, from: 1e-6 },
        { suffix: 'mm', metres: 1e-3, from: 1e-3 },
        { suffix: 'm', metres: 1, from: 1 },
        {
            suffix: 'km',
            metres: METRES_PER_KILOMETRE,
            from: METRES_PER_KILOMETRE,
        },
    ],
    imperial: [
        { suffix: 'in', metres: 0.0254, from: 0 },
        { suffix: 'ft', metres: 0.3048, from: 0.9144 },
        { suffix: 'mi', metres: 1609.344, from: 1609.344 },
    ],
    us: [
        { suffix: 'in', metres: 1 / 39.37, from: 0 },
        { suffix: 'ft', metres: 0.30480061, from: 0.9144 },
        { suffix: 'mi', metres: 1609.3472, from: 1609.344 },
    ],
    nautical: [
        {
            suffix: 'NM',
            metres: nauticalMilesToKilometres(1) * METRES_PER_KILOMETRE,
            from: 0,
        },
    ],
};

/** The digits a round distance starts with: 1, 2, 5, 10, 20, 50, 100... */
const LEADING_DIGITS = [1, 2, 5] as const;

export {
    tagName,
    CSS_CLASSES,
    DEFAULTS,
    OBSERVED_ATTRIBUTES,
    UNIT_STEPS,
    LEADING_DIGITS,
};
