import { LEADING_DIGITS, UNIT_STEPS } from './scale-line.constants';
import type { Scale, ScaleLineUnits } from './scale-line.types';

/** A round distance, in the unit it is said in, and the width of its bar. */
interface Candidate {
    count: number;
    /** How many decimals the distance is written with: 0.5 has one. */
    decimals: number;
    width: number;
}

/**
 * The bar of a scale line: a round distance (1, 2, 5, 10, 20, 50... of a unit)
 * and the width in pixels that it has on a map where a pixel covers
 * `groundResolution` metres. It is the first round distance whose bar is at
 * least `minWidth` pixels wide, unless that one is `maxWidth` or wider and
 * there is a shorter one, which is used instead. It is `null` where there is
 * no scale to give (a resolution that is not a positive number).
 *
 * It is a pure function: the widget gives it what the map says, and draws what
 * it answers.
 */
const computeScale = (
    groundResolution: number,
    units: ScaleLineUnits,
    minWidth: number,
    maxWidth?: number
): Scale | null => {
    if (!Number.isFinite(groundResolution) || groundResolution <= 0) {
        return null;
    }

    // The unit is chosen by the shortest distance the bar can have.
    const steps = UNIT_STEPS[units];
    const shortest = minWidth * groundResolution;
    const unit =
        steps.filter((step) => step.from <= shortest).at(-1) ?? steps[0];
    const resolution = groundResolution / unit.metres;

    const candidate = (index: number): Candidate => {
        const decimals = Math.floor(index / 3);
        const count =
            LEADING_DIGITS[((index % 3) + 3) % 3] * Math.pow(10, decimals);
        return { count, decimals, width: Math.round(count / resolution) };
    };

    let index = 3 * Math.floor(Math.log10(minWidth * resolution));
    let previous: Candidate | null = null;
    let current = candidate(index);
    while (current.width < minWidth) {
        previous = current;
        current = candidate(++index);
    }

    const tooWide = maxWidth !== undefined && current.width >= maxWidth;
    const { count, decimals, width } = tooWide && previous ? previous : current;
    if (!Number.isFinite(width)) return null;

    const digits = decimals < 0 ? -decimals : 0;
    return { width, label: `${count.toFixed(digits)} ${unit.suffix}` };
};

export { computeScale };
