import '../../shared/layout.css';
import '../../shared/map-demo.css';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';
import type { ExampleSection } from '../section.types';

/**
 * Puts an indicator in the middle of a box that stands in for the map. An
 * indicator does not place itself: over a map it is centered with CSS, against
 * the middle of the map and moved back by half of its own size.
 */
const centeredInBox = (indicator: LoadingIndicator): HTMLElement => {
    indicator.style.position = 'absolute';
    indicator.style.top = '50%';
    indicator.style.left = '50%';
    indicator.style.transform = 'translate(-50%, -50%)';

    const box = document.createElement('div');
    box.className = 'map-demo';
    box.append(indicator);
    return box;
};

export const loadingIndicatorSection: ExampleSection = {
    id: 'loading-indicator',
    title: 'Loading indicator',
    description:
        'A card with an icon and a label that fades in while something loads. The switch sets `loading` on all of them. The indicator does not place itself: the page centers each one in its box, which stands in for the map. Drag the corner of a box to resize it.',
    render(container) {
        // The default: it says "Loading", with a spinner below. `loading` is
        // the state: without it the card is faded out.
        const plain = new LoadingIndicator();
        plain.loading = true;

        // Another label, and a bigger card: `label` is what it says and
        // `--loading-indicator-size` how big the card is.
        const layers = new LoadingIndicator();
        layers.label = 'Loading layers';
        layers.loading = true;
        layers.style.setProperty('--loading-indicator-size', '10rem');

        // Another icon, above the label: `icon` is a list of classes, as in
        // the button (here Font Awesome: `fa-spin` makes it turn), and
        // `iconPosition` is `bottom` (the default), `top`, `start` or `end`.
        const syncing = new LoadingIndicator();
        syncing.label = 'Syncing';
        syncing.icon = 'fa-solid fa-circle-notch fa-spin';
        syncing.iconPosition = 'top';
        syncing.loading = true;

        // At the start of the label: side by side, and the card is as big as
        // what it holds, not a square. `end` is the icon after the label.
        const saving = new LoadingIndicator();
        saving.label = 'Saving';
        saving.icon = 'fa-solid fa-gear fa-spin';
        saving.iconPosition = 'start';
        saving.loading = true;

        // Whoever knows when something loads sets `loading`: here, a switch.
        const loading = new Switch();
        loading.text = 'Loading';
        loading.checked = true;
        loading.addEventListener('change', () => {
            for (const indicator of [plain, layers, syncing, saving]) {
                indicator.loading = loading.checked;
            }
        });

        const boxes = document.createElement('div');
        boxes.className = 'row row-start';
        boxes.append(
            centeredInBox(plain),
            centeredInBox(layers),
            centeredInBox(syncing),
            centeredInBox(saving)
        );

        const controls = document.createElement('div');
        controls.className = 'row';
        controls.append(loading);

        container.append(boxes, controls);
    },
};
