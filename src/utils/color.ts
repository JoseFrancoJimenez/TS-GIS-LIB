/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`; the `#` is optional. */
const HEX_COLOR = /^#?(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;

const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max);

/**
 * Converts a hexadecimal colour to an RGBA string.
 *
 * Accepts `#rgb`, `#rgba`, `#rrggbb` and `#rrggbbaa` (the `#` is optional).
 * Without `alpha`, the colour keeps the opacity written in the hex (opaque if
 * it has none); with it, `alpha` wins. `alpha` is limited to 0–1.
 *
 * @param hex - The hexadecimal colour to convert.
 * @param alpha - The opacity to apply, from 0 to 1.
 * @returns The colour formatted as rgba.
 * @throws {TypeError} If `hex` is not a valid hexadecimal colour.
 */
function hexToRgba(hex: string, alpha?: number): string {
    if (!HEX_COLOR.test(hex)) {
        throw new TypeError(`Invalid hex colour: "${hex}"`);
    }

    const digits = hex.replace(/^#/, '');
    const expanded = digits.length <= 4 ? digits.replace(/./g, '$&$&') : digits;

    const red = Number.parseInt(expanded.slice(0, 2), 16);
    const green = Number.parseInt(expanded.slice(2, 4), 16);
    const blue = Number.parseInt(expanded.slice(4, 6), 16);
    const hexAlpha =
        expanded.length === 8
            ? Number.parseInt(expanded.slice(6, 8), 16) / 255
            : 1;

    const opacity = clamp(alpha ?? hexAlpha, 0, 1);

    // Three decimals are enough for a byte of opacity (1/255 ≈ 0.004).
    return `rgba(${red}, ${green}, ${blue}, ${Math.round(opacity * 1000) / 1000})`;
}

export { hexToRgba };
