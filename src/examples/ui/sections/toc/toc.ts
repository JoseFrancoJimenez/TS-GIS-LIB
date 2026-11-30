import '../../shared/layout.css';
import './toc.css';
import { Button } from '@/ui/buttons';
import { Toc } from '@/widgets/toc';
import type {
    TocOrderChangeDetail,
    TocVisibleChangeDetail,
} from '@/widgets/toc';
import { captioned, pair } from '../../shared/pair';
import type { ExampleSection } from '../section.types';

export const tocSection: ExampleSection = {
    id: 'toc',
    title: 'Table of contents',
    sourcePath: 'src/widgets/toc/toc.ts',
    description:
        'A list of layers that the user turns on and off and reorders, in groups if there are any. It knows nothing about the map: it tells the page what the user does, and the page does the rest (the lines under the list show what it heard). Each row has, at the end, a handle and two buttons. An item only moves inside its group, never into another one or out of its own: drag the handle with the pointer to put it before or after its siblings (a line shows where; a group moves with what it holds; Escape cancels). The two buttons, up and down, do the same one place at a time, and they are what the keyboard uses. The line under the list also shows the order of the layers, from the top, which is what a map needs to stack them. The buttons under the list are the page: it disables a layer (as if it had failed to load), turns another one on and off by itself, which dispatches nothing, and reads the list as it is now.',
    render(container) {
        // The layers and the groups, from the top. A group has `children`.
        // A layer is on unless it says `visible: false`; a group is open
        // unless it says `expanded: false`; the `id` is unique among all.
        const toc = new Toc();
        toc.items = [
            { id: 'boundaries', label: 'Boundaries' },
            {
                id: 'transport',
                label: 'Transport',
                children: [
                    { id: 'roads', label: 'Roads' },
                    { id: 'railways', label: 'Railways', visible: false },
                    {
                        id: 'public',
                        label: 'Public transport',
                        expanded: false,
                        children: [
                            { id: 'metro', label: 'Metro' },
                            { id: 'tram', label: 'Tram' },
                        ],
                    },
                ],
            },
            { id: 'water', label: 'Water' },
            { id: 'buildings', label: 'Buildings', visible: false },
        ];

        // What the user does: the page shows or hides the layer, or draws the
        // layers in the order it is told. Here it only says so.
        const visible = document.createElement('small');
        visible.textContent = 'Turn a layer on or off.';
        toc.addEventListener('visiblechange', (event) => {
            const { id, visible: on } = (
                event as CustomEvent<TocVisibleChangeDetail>
            ).detail;
            visible.textContent = `visiblechange: ${id} is ${on ? 'on' : 'off'}`;
        });

        const order = document.createElement('small');
        order.textContent = 'Move a layer or a group.';
        toc.addEventListener('orderchange', (event) => {
            const detail = (event as CustomEvent<TocOrderChangeDetail>).detail;
            const place = detail.parentId ?? 'the top';
            order.textContent = `orderchange: ${detail.id} is at ${detail.index} in ${place}. The layers, from the top (toc.order): ${toc.order.join(', ')}`;
        });

        // The page changes a layer. None of this dispatches an event.
        let roadsFailed = false;
        const fail = new Button();
        fail.text = 'Roads fails to load';
        fail.addEventListener('click', () => {
            roadsFailed = !roadsFailed;
            toc.setDisabled('roads', roadsFailed);
            fail.text = roadsFailed ? 'Roads loads' : 'Roads fails to load';
        });

        const flip = new Button();
        flip.text = 'Turn Water on or off';
        flip.addEventListener('click', () => {
            // `items` has what the toc shows now: the user may have changed it.
            const water = toc.items.find((item) => item.id === 'water');
            if (water && 'visible' in water) {
                toc.setVisible('water', !water.visible);
            }
        });

        // Reading `items` gives the list as it is now: the order, what is on,
        // what is disabled and what is open.
        const state = document.createElement('pre');
        state.className = 'toc-state';
        const read = new Button();
        read.text = 'Read the list';
        read.addEventListener('click', () => {
            state.textContent = JSON.stringify(toc.items, null, 1);
        });

        const buttons = document.createElement('div');
        buttons.className = 'row';
        buttons.append(fail, flip, read);

        const box = document.createElement('div');
        box.className = 'toc-demo';
        box.append(toc, visible, order, buttons, state);

        // With no groups it is a plain list of layers. The texts of the two
        // buttons are properties, as they are in every component.
        const flat = new Toc();
        flat.moveUpLabel = 'Subir';
        flat.moveDownLabel = 'Bajar';
        flat.items = [
            { id: 'roads', label: 'Carreteras' },
            { id: 'rivers', label: 'Ríos', visible: false },
            { id: 'lakes', label: 'Lagos', disabled: true },
        ];

        const flatBox = document.createElement('div');
        flatBox.className = 'toc-demo';
        flatBox.append(flat);

        container.append(
            pair(
                captioned(
                    'Groups, a layer that is off and a group that starts closed.',
                    box
                ),
                captioned(
                    'No groups, in Spanish, with a layer that cannot be changed.',
                    flatBox
                )
            )
        );
    },
};
