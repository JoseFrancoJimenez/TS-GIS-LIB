/**
 * Escapes a plain-text string for safe interpolation into an HTML template literal.
 * Encodes &, <, >, and " — sufficient for text content and double-quoted attribute values.
 *
 * @param text - The plain text.
 * @returns The text with those characters as entities.
 */
const esc = (text: string): string =>
    text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

/**
 * Gives a control an accessible name when visible text does not provide one,
 * and mirrors the host's `title` onto it. The name is the host's `aria-label`,
 * else its `title`, else `defaultLabel`. With visible text, the control gets no
 * `aria-label`, so the text names it.
 *
 * @param host - The element the page sets `title` and `aria-label` on.
 * @param control - The element inside it that gets the name.
 * @param hasVisibleText - Whether the control shows text that names it.
 * @param defaultLabel - The name when the host gives none.
 */
const syncAccessibleName = (
    host: HTMLElement,
    control: HTMLElement,
    hasVisibleText: boolean,
    defaultLabel: string
): void => {
    control.title = host.title;

    const name = host.getAttribute('aria-label');
    if (name) {
        control.setAttribute('aria-label', name);
    } else if (!hasVisibleText) {
        control.setAttribute('aria-label', host.title || defaultLabel);
    } else {
        control.removeAttribute('aria-label');
    }
};

/**
 * Padding for fitting a view into `container` while `overlay` covers its
 * bottom part: `defaultPadding`, with the covered height added to the bottom.
 * Order is [top, right, bottom, left], as in OpenLayers.
 *
 * @param container - The element the view is fitted into.
 * @param overlay - The element that covers the bottom part of the container.
 * @param defaultPadding - The padding when nothing covers the container.
 * @returns The padding: the default, with the covered height added to the bottom.
 */
const computeZoomPadding = (
    container: HTMLElement,
    overlay: HTMLElement,
    defaultPadding: [number, number, number, number] = [24, 24, 24, 24]
): [number, number, number, number] => {
    const coveredHeight = Math.max(
        0,
        container.getBoundingClientRect().bottom -
            overlay.getBoundingClientRect().top
    );
    const [top, right, bottom, left] = defaultPadding;
    return [top, right, bottom + coveredHeight, left];
};

export { esc, syncAccessibleName, computeZoomPadding };
