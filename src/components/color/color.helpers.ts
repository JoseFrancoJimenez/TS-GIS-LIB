import type { Color } from './color';
import type { ColorChannels } from './color.types';

/** The digits of `#rgb` or `#rrggbb`, without the `#`. */
const HEX_DIGITS = /^(?:[\da-f]{3}|[\da-f]{6})$/i;

const NUMBER = '(\\d+\\.?\\d*|\\.\\d+)';

/** `rgb(r, g, b)` or `rgba(r, g, b, a)`, with commas. */
const RGB_TEXT = new RegExp(
    `^rgba?\\(\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*(?:,\\s*${NUMBER}\\s*)?\\)$`,
    'i'
);

/**
 * A channel as two hexadecimal digits.
 *
 * @param channel - The channel, from 0 to 255.
 * @returns The digits, such as `0a` or `ff`.
 */
const channelToHex = (channel: number): string =>
    channel.toString(16).padStart(2, '0');

/**
 * The channels of a hexadecimal colour.
 *
 * @param text - `#rgb` or `#rrggbb` (the `#` is optional).
 * @returns The channels, opaque; `null` if the text is not that.
 */
const parseHex = (text: string): ColorChannels | null => {
    const digits = text.replace(/^#/, '');
    if (!HEX_DIGITS.test(digits)) return null;

    // `f80` is `ff8800`: each digit is doubled.
    const full = digits.length === 3 ? digits.replace(/./g, '$&$&') : digits;
    const byte = (start: number): number =>
        Number.parseInt(full.slice(start, start + 2), 16);

    return [byte(0), byte(2), byte(4), 1];
};

/**
 * The channels of `rgb()` or `rgba()`.
 *
 * @param text - The text.
 * @returns The channels; `null` if the text is not one of them.
 */
const parseRgb = (text: string): ColorChannels | null => {
    const match = RGB_TEXT.exec(text);
    if (!match) return null;

    const [red, green, blue, alpha] = match.slice(1).map(Number);
    return [red, green, blue, match[4] === undefined ? 1 : alpha];
};

/**
 * Builds a CSS linear gradient (left to right) with the colours spread evenly.
 *
 * @param colors The colours, from the first stop to the last
 * @returns The gradient; the colour itself for one, and `''` for none
 */
const buildGradient = (colors: readonly Color[]): string => {
    if (colors.length === 0) return '';
    if (colors.length === 1) return colors[0].toRgba();

    const step = 100 / (colors.length - 1);
    const stops = colors.map(
        (color, index) => `${color.toRgba()} ${index * step}%`
    );

    return `linear-gradient(90deg, ${stops.join(', ')})`;
};

export { buildGradient, channelToHex, parseHex, parseRgb };
