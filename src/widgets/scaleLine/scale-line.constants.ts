import type { ScaleLineUnits, UnitStep } from './scale-line.types';
import {
    feetToMetres,
    inchesToMetres,
    kilometresToMetres,
    milesToMetres,
    millimetresToMetres,
    nauticalMilesToMetres,
    usFeetToMetres,
    usInchesToMetres,
    usMilesToMetres,
} from '@/utils/core';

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

/**
 * The units of each system, from the smallest. A distance is said in the last
 * one whose `from` it reaches: 500 m, but 1.5 km. Inches are used up to a yard
 * (3 feet), and feet up to a mile. A web map does not zoom in far enough to
 * need anything smaller than a millimetre.
 */
const UNIT_STEPS: Record<ScaleLineUnits, readonly UnitStep[]> = {
    metric: [
        { suffix: 'mm', metres: millimetresToMetres(1), from: 0 },
        { suffix: 'm', metres: 1, from: 1 },
        {
            suffix: 'km',
            metres: kilometresToMetres(1),
            from: kilometresToMetres(1),
        },
    ],
    imperial: [
        { suffix: 'in', metres: inchesToMetres(1), from: 0 },
        { suffix: 'ft', metres: feetToMetres(1), from: feetToMetres(3) },
        { suffix: 'mi', metres: milesToMetres(1), from: milesToMetres(1) },
    ],
    us: [
        { suffix: 'in', metres: usInchesToMetres(1), from: 0 },
        { suffix: 'ft', metres: usFeetToMetres(1), from: usFeetToMetres(3) },
        { suffix: 'mi', metres: usMilesToMetres(1), from: usMilesToMetres(1) },
    ],
    nautical: [{ suffix: 'NM', metres: nauticalMilesToMetres(1), from: 0 }],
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
