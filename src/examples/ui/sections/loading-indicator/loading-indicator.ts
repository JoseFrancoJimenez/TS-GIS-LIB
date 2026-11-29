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
    sourcePath: 'src/ui/loadingIndicator/loading-indicator.ts',
    description:
        'A card with an icon and a label that fades in while something loads. Each one has its own icon; the first three have it above or below the label, and the last two beside it. The switch sets `loading` on all of them. The indicator does not place itself: the page centers each one in its box, which stands in for the map. Drag the corner of a box to resize it.',
    render(container) {
        // `loading` is the state: without it the card is faded out. `icon` is
        // a list of classes, as in the button (here Font Awesome: `fa-spin-pulse`
        // turns it in steps). Without `icon` the card has a round spinner of
        // its own. The label is "Loading" unless `label` says otherwise, and
        // the icon goes below it unless `iconPosition` says otherwise.
        const plain = new LoadingIndicator();
        plain.icon = 'fa-solid fa-spinner fa-spin-pulse';
        plain.loading = true;

        // Another label, another icon and a bigger card: `label` is what it
        // says and `--loading-indicator-size` how big the card is. (`fa-bounce`
        // is an icon that moves without turning.)
        const layers = new LoadingIndicator();
        layers.label = 'Loading layers';
        layers.icon = 'fa-solid fa-layer-group fa-bounce';
        layers.style.setProperty('--loading-indicator-size', '10rem');
        layers.loading = true;

        // Above the label: `iconPosition` is `bottom` (the default), `top`,
        // `start` or `end`.
        const syncing = new LoadingIndicator();
        syncing.label = 'Syncing';
        syncing.icon = 'fa-solid fa-circle-notch fa-spin';
        syncing.iconPosition = 'top';
        syncing.loading = true;

        // At the start of the label: side by side, and the card is as big as
        // what it holds, not a square.
        const saving = new LoadingIndicator();
        saving.label = 'Saving';
        saving.icon = 'fa-solid fa-gear fa-spin';
        saving.iconPosition = 'start';
        saving.loading = true;

        // At the end of the label: side by side too, with the icon after the
        // text. `start` and `end` follow the direction of the text, so in a
        // right-to-left page they swap sides.
        const downloading = new LoadingIndicator();
        downloading.label = 'Downloading';
        downloading.icon = 'fa-solid fa-cloud-arrow-down fa-fade';
        downloading.iconPosition = 'end';
        downloading.loading = true;

        // Whoever knows when something loads sets `loading`: here, a switch.
        const loading = new Switch();
        loading.text = 'Loading';
        loading.checked = true;
        loading.addEventListener('change', () => {
            for (const indicator of [
                plain,
                layers,
                syncing,
                saving,
                downloading,
            ]) {
                indicator.loading = loading.checked;
            }
        });

        const boxes = document.createElement('div');
        boxes.className = 'row row-start';
        boxes.append(
            centeredInBox(plain),
            centeredInBox(layers),
            centeredInBox(syncing),
            centeredInBox(saving),
            centeredInBox(downloading)
        );

        const controls = document.createElement('div');
        controls.className = 'row';
        controls.append(loading);

        container.append(boxes, controls);
    },
};
