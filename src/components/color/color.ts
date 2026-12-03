import { channelToHex, parseHex, parseRgb } from './color.helpers';
import type { ColorChannels } from './color.types';
import { clamp } from '@/utils/core';

/**
 * A colour: red, green and blue (0 to 255) and its opacity (0 to 1). It is
 * made with one of the static methods, and it does not change: `withAlpha()`
 * gives another one.
 *
 * ```typescript
 * Color.fromHex('#4575b4');              // '#rgb' or '#rrggbb', and the opacity if it has one
 * Color.fromRgb(69, 117, 180, 0.5);      // red, green and blue, and the opacity
 * Color.fromArray([69, 117, 180, 0.5]);  // the same, as an array
 * Color.parse('rgba(69, 117, 180, 0.5)'); // the text of a hex colour, rgb() or rgba()
 *
 * Color.fromHex('#4575b4').toRgba();     // 'rgba(69, 117, 180, 1)'
 * Color.fromHex('#4575b4').toArray();    // [69, 117, 180, 1]
 * ```
 *
 * The formats are `#rgb` and `#rrggbb` (the `#` is optional), `rgb(r, g, b)`,
 * `rgba(r, g, b, a)` (with commas) and an array of the channels. Anything else
 * throws a `TypeError`. The channels are rounded to a whole number, and kept
 * inside their range.
 */
class Color {
    readonly red: number;
    readonly green: number;
    readonly blue: number;
    readonly alpha: number;

    private constructor(red: number, green: number, blue: number, alpha = 1) {
        this.red = Math.round(clamp(red, 0, 255));
        this.green = Math.round(clamp(green, 0, 255));
        this.blue = Math.round(clamp(blue, 0, 255));
        this.alpha = clamp(alpha, 0, 1);
    }

    /**
     * From red, green and blue (0 to 255) and the opacity (0 to 1).
     *
     * @param red - The red channel.
     * @param green - The green channel.
     * @param blue - The blue channel.
     * @param alpha - The opacity.
     * @returns The colour.
     */
    static fromRgb(red: number, green: number, blue: number, alpha = 1): Color {
        return new Color(red, green, blue, alpha);
    }

    /**
     * From `[red, green, blue]` or `[red, green, blue, alpha]`.
     *
     * @param channels - The channels.
     * @returns The colour.
     * @throws {TypeError} If it is not an array of three or four numbers.
     */
    static fromArray(channels: readonly number[]): Color {
        const valid =
            (channels.length === 3 || channels.length === 4) &&
            channels.every((channel) => Number.isFinite(channel));

        if (!valid) throw new TypeError(`Invalid colour array: [${channels}]`);
        return new Color(channels[0], channels[1], channels[2], channels[3]);
    }

    /**
     * From `#rgb` or `#rrggbb` (the `#` is optional), and the opacity (0 to 1).
     *
     * @param hex - The hexadecimal text.
     * @param alpha - The opacity.
     * @returns The colour.
     * @throws {TypeError} If the text is not a hexadecimal colour.
     */
    static fromHex(hex: string, alpha = 1): Color {
        const channels = parseHex(hex.trim());

        if (!channels) throw new TypeError(`Invalid hex colour: "${hex}"`);
        return new Color(channels[0], channels[1], channels[2], alpha);
    }

    /**
     * From the text of a colour: `#rgb`, `#rrggbb`, `rgb()` or `rgba()`.
     *
     * @param text - The text.
     * @returns The colour.
     * @throws {TypeError} If the text is none of them.
     */
    static parse(text: string): Color {
        const value = text.trim();
        const channels = parseRgb(value) ?? parseHex(value);

        if (!channels) throw new TypeError(`Invalid colour: "${text}"`);
        return new Color(...channels);
    }

    /**
     * The same colour with another opacity.
     *
     * @param alpha - The opacity, from 0 to 1.
     * @returns A new colour; this one does not change.
     */
    withAlpha(alpha: number): Color {
        return new Color(this.red, this.green, this.blue, alpha);
    }

    /** `[red, green, blue, alpha]`. */
    toArray(): ColorChannels {
        return [this.red, this.green, this.blue, this.alpha];
    }

    /** `rgb(r, g, b)`, without the opacity. */
    toRgb(): string {
        return `rgb(${this.red}, ${this.green}, ${this.blue})`;
    }

    /** `rgba(r, g, b, a)`; the opacity has up to three decimals. */
    toRgba(): string {
        const alpha = Math.round(this.alpha * 1000) / 1000;
        return `rgba(${this.red}, ${this.green}, ${this.blue}, ${alpha})`;
    }

    /** `#rrggbb`, without the opacity. */
    toHex(): string {
        const channels = [this.red, this.green, this.blue];
        return `#${channels.map(channelToHex).join('')}`;
    }
}

export { Color };
