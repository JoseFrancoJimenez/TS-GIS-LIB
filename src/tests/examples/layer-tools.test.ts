// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectLayerTools } from '../../examples/app/ui/layer-tools';
import type { LayersFilter } from '../../examples/app/ui/layers-filter';
import type { LayersToc } from '../../examples/app/ui/layers-toc';
import { Button } from '@/ui/buttons';
import { Toolbox } from '@/ui/toolbox';

/** A toolbox with the two tools: the table of contents and the filter. */
const createToolbox = (): Toolbox => {
    const toolbox = new Toolbox();
    for (const id of ['toc', 'filter']) {
        const button = new Button();
        button.title = id;
        toolbox.addTool({
            id,
            title: id,
            button,
            content: document.createElement('div'),
        });
    }
    return document.body.appendChild(toolbox);
};

/** The two tools, which only have what the page listens to, and the toolbox that holds them. */
const create = () => {
    const toc = document.createElement('div') as unknown as LayersToc;
    const showLayer = vi.fn();
    const filter = Object.assign(document.createElement('div'), {
        showLayer,
    }) as unknown as LayersFilter;
    const toolbox = createToolbox();

    connectLayerTools(toc, filter, toolbox);
    return { toc, filter, toolbox, showLayer };
};

/** The user presses a badge of a layer. */
const pressBadge = (toc: LayersToc, id: string, badgeId: string): void => {
    toc.dispatchEvent(
        new CustomEvent('badgeclick', {
            detail: { id, badgeId },
            bubbles: true,
        })
    );
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('connectLayerTools', () => {
    describe('when the funnel of a layer is pressed', () => {
        it('opens the filter', () => {
            const { toc, toolbox } = create();

            pressBadge(toc, 'earthquakes', 'filtered');

            expect(toolbox.active).toBe('filter');
        });

        it('has the filter show that layer', () => {
            const { toc, showLayer } = create();

            pressBadge(toc, 'earthquakes', 'filtered');

            expect(showLayer).toHaveBeenCalledTimes(1);
            expect(showLayer).toHaveBeenCalledWith('earthquakes');
        });

        it('opens the filter from the table of contents, which was the tool that was open', () => {
            const { toc, toolbox } = create();
            toolbox.active = 'toc';

            pressBadge(toc, 'earthquakes', 'filtered');

            expect(toolbox.active).toBe('filter');
        });
    });

    it('does nothing for another badge', () => {
        const { toc, toolbox, showLayer } = create();
        toolbox.active = 'toc';

        pressBadge(toc, 'railways', 'failed');

        expect(toolbox.active).toBe('toc');
        expect(showLayer).not.toHaveBeenCalled();
    });

    describe('when the filter asks for the table of contents', () => {
        it('opens it', () => {
            const { filter, toolbox } = create();
            toolbox.active = 'filter';

            filter.dispatchEvent(
                new CustomEvent('tocrequest', { bubbles: true })
            );

            expect(toolbox.active).toBe('toc');
        });

        it('does not have the filter show a layer', () => {
            const { filter, showLayer } = create();

            filter.dispatchEvent(
                new CustomEvent('tocrequest', { bubbles: true })
            );

            expect(showLayer).not.toHaveBeenCalled();
        });
    });
});
