// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectLayerTools } from '../../examples/app/ui/layer-tools';
import type { LayersFilter } from '../../examples/app/ui/layers-filter';
import type { LayersLegend } from '../../examples/app/ui/layers-legend';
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

/** The tools, which only have what the page listens to, and the toolbox that holds them. */
const create = () => {
    const toc = document.createElement('div') as unknown as LayersToc;
    const legend = document.createElement('div') as unknown as LayersLegend;
    const showLayer = vi.fn();
    const filter = Object.assign(document.createElement('div'), {
        showLayer,
    }) as unknown as LayersFilter;
    const toolbox = createToolbox();

    connectLayerTools(toc, legend, filter, toolbox);
    return { toc, legend, filter, toolbox, showLayer };
};

/** The user presses a badge of a layer. */
const pressBadge = (source: HTMLElement, id: string, badgeId: string): void => {
    source.dispatchEvent(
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

    describe('when the funnel of a layer is pressed in the legend', () => {
        it('opens the filter with that layer, as in the table of contents', () => {
            const { legend, toolbox, showLayer } = create();

            pressBadge(legend, 'earthquakes', 'filtered');

            expect(toolbox.active).toBe('filter');
            expect(showLayer).toHaveBeenCalledWith('earthquakes');
        });

        it('does nothing for another badge', () => {
            const { legend, toolbox, showLayer } = create();

            pressBadge(legend, 'railways', 'failed');

            expect(toolbox.active).toBeNull();
            expect(showLayer).not.toHaveBeenCalled();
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
