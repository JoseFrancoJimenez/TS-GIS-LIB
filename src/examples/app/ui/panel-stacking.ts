import type { Panel } from '@/ui/panel';
import type { Toolbox } from '@/ui/toolbox';

/**
 * Draws the panels that float over the map in the order they were opened or
 * used: the last one opened, or pressed with the pointer, is in front of the
 * others, whichever corner it is in. Without this, each panel sits at the same
 * level and the one that comes later in the page covers the others, however
 * long ago it was opened.
 *
 * The panels do not know each other, nor what they are in: it is this function,
 * the composer, that listens to them. It stacks the panel of each toolbox (it
 * hears `toolchange`, since a toolbox keeps the `openchange` of its panel to
 * itself) and the panels that are in the shell on their own. A toolbox that
 * changes tool while it is open counts as opened again, so it comes to the
 * front. Pressing the pointer anywhere on an open panel brings it to the front
 * too (as it happens, so that what is pressed is already in front when the
 * press ends, and even if what was pressed stops the event).
 *
 * The panels get a `z-index` of 1, 2, 3... from the back to the front, only
 * while they are open, so the toolbars have to be above all of them (no panel
 * may cover a button): see `--toolbar-z-index` in `gis-application-example.css`.
 *
 * Call it once the toolboxes are in the page. A panel that is open when it is
 * called is put at the back, in the order it is given, toolboxes first.
 */
const stackPanels = (
    toolboxes: readonly Toolbox[],
    panels: readonly Panel[]
): void => {
    // The elements that are open, from the back to the front.
    const open: HTMLElement[] = [];

    /** Moves an element to the front if it is open, or takes it out if not. */
    const update = (element: HTMLElement, isOpen: boolean): void => {
        const index = open.indexOf(element);
        if (index >= 0) open.splice(index, 1);

        if (isOpen) open.push(element);
        else element.style.zIndex = '';

        open.forEach((each, rank) => (each.style.zIndex = String(rank + 1)));
    };

    /** Stacks a panel by whether it is open, now and when it is pressed. */
    const track = (panel: HTMLElement, isOpen: () => boolean): void => {
        const onPointerDown = (): void => {
            if (isOpen()) update(panel, true);
        };

        update(panel, isOpen());
        panel.addEventListener('pointerdown', onPointerDown, { capture: true });
    };

    for (const toolbox of toolboxes) {
        const { panel } = toolbox.elems;
        const onToolChange = (): void => update(panel, toolbox.active !== null);

        track(panel, () => toolbox.active !== null);
        toolbox.addEventListener('toolchange', onToolChange);
    }

    for (const panel of panels) {
        const onOpenChange = (): void => update(panel, panel.open);

        track(panel, () => panel.open);
        panel.addEventListener('openchange', onOpenChange);
    }
};

export { stackPanels };
