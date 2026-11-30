import '../../shared/pair.css';
import '../../shared/shell.css';
import './toolbar.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { MapUIShell } from '@/ui/mapShell';
import { Panel } from '@/ui/panel';
import { Toolbar, TOOLBAR_ORIENTATIONS } from '@/ui/toolbar';
import type { ToolbarOrientation } from '@/ui/toolbar';

interface ToolbarShellExampleElements extends ElemsRecord {
    shell: MapUIShell;
    layersButton: Button;
    legendButton: Button;
    searchButton: Button;
    layersPanel: Panel;
    legendPanel: Panel;
    searchPanel: Panel;
}

/**
 * A map shell (with no map) with a toolbar in each of its four corners, all in
 * the same orientation (the `orientation` attribute). A corner stacks what it
 * holds from the edge it is in, and a toolbar in a right corner lines up with
 * the right edge. The top left one opens a panel per tool: beside it if the
 * toolbars are vertical, below it if they are horizontal (the `horizontal`
 * class only tells the page's CSS where to put them).
 *
 * What a page does with a toolbar to open panels: for each tool it makes a
 * button AND a panel of its own, puts the panel in the shell and opens it on
 * click. The toolbar and the panels know nothing about each other, and neither
 * do they know the shell: it is this component, the composer, that wires them.
 * The toolbars, the buttons and the panels are in the markup.
 */
class ToolbarShellExample extends WebComponent<ToolbarShellExampleElements> {
    static readonly tagName: string = 'toolbar-shell-example';
    static readonly rootClass: RootClasses = 'ui-example';

    /** The orientation of the toolbars: `vertical` (default) or `horizontal`. */
    get orientation(): ToolbarOrientation {
        const value = this.getAttribute('orientation');
        return (
            TOOLBAR_ORIENTATIONS.find((option) => option === value) ??
            TOOLBAR_ORIENTATIONS[0]
        );
    }

    set orientation(value: ToolbarOrientation) {
        this.setAttribute('orientation', value);
    }

    /** Each button of the top left toolbar opens its panel. */
    afterRender(): void {
        const { shell } = this.elems;
        const { layersButton, legendButton, searchButton } = this.elems;
        const { layersPanel, legendPanel, searchPanel } = this.elems;

        layersButton.addEventListener('click', () => layersPanel.toggle());
        legendButton.addEventListener('click', () => legendPanel.toggle());
        searchButton.addEventListener('click', () => searchPanel.toggle());

        // Opening one panel closes the others: the page does it, not the panels.
        shell.addEventListener('openchange', this.#onOpenChange);
    }

    html(): string {
        const { tagName: shell } = MapUIShell;
        const { tagName: toolbar } = Toolbar;
        const { tagName: button } = Button;
        const { tagName: panel } = Panel;
        const { orientation } = this;
        const horizontal = orientation === 'horizontal' ? ' horizontal' : '';

        return `
            <${shell} class="shell${horizontal}" data-elem="shell">
                <!-- Top left. Each one also opens a panel. -->
                <${toolbar} slot="topLeft" label="Panels" orientation="${orientation}">
                    <${button} icon="fa-solid fa-layer-group" title="Layers" data-elem="layersButton"></${button}>
                    <${button} icon="fa-solid fa-list" title="Legend" data-elem="legendButton"></${button}>
                    <${button} icon="fa-solid fa-magnifying-glass" title="Search" data-elem="searchButton"></${button}>
                </${toolbar}>

                <!-- The panels go in the shell's free-positioning area (the
                     \`manual\` container, which is where a child with no \`slot\`
                     goes), so the page places them: see toolbar.css. -->
                <${panel} label="Layers" data-elem="layersPanel"><p>Roads, rivers</p></${panel}>
                <${panel} label="Legend" data-elem="legendPanel"><p>Primary, secondary</p></${panel}>
                <${panel} label="Search" data-elem="searchPanel"><p>Find a place</p></${panel}>

                <!-- Top right. One of them is disabled: the keyboard skips it. -->
                <${toolbar} slot="topRight" label="View" orientation="${orientation}">
                    <${button} icon="fa-solid fa-plus" title="Zoom in"></${button}>
                    <${button} icon="fa-solid fa-minus" title="Zoom out"></${button}>
                    <${button} icon="fa-solid fa-house" title="Home (disabled)" disabled></${button}>
                    <${button} icon="fa-solid fa-expand" title="Full screen"></${button}>
                </${toolbar}>

                <!-- Bottom left. -->
                <${toolbar} slot="bottomLeft" label="Measure" orientation="${orientation}">
                    <${button} icon="fa-solid fa-ruler" title="Measure"></${button}>
                    <${button} icon="fa-solid fa-pen" title="Draw"></${button}>
                    <${button} icon="fa-solid fa-eraser" title="Erase"></${button}>
                </${toolbar}>

                <!-- Bottom right. -->
                <${toolbar} slot="bottomRight" label="Location" orientation="${orientation}">
                    <${button} icon="fa-solid fa-location-crosshairs" title="My location"></${button}>
                    <${button} icon="fa-solid fa-expand" title="Full screen"></${button}>
                    <${button} icon="fa-solid fa-print" title="Print"></${button}>
                </${toolbar}>
            </${shell}>
        `;
    }

    /** The panel that opened stays; the others close. */
    #onOpenChange = (event: Event): void => {
        const opened = event.target as Panel;
        if (!opened.open) return;

        const { layersPanel, legendPanel, searchPanel } = this.elems;
        for (const panel of [layersPanel, legendPanel, searchPanel]) {
            if (panel !== opened) panel.open = false;
        }
    };
}

customElements.define(ToolbarShellExample.tagName, ToolbarShellExample);

/**
 * Two map shells (with no map), side by side, with a toolbar in each corner:
 * all vertical in one, all horizontal in the other. A toolbar is only a bar of
 * buttons: it has no panel. In both shells the top left toolbar shows what a
 * composer does with one: it opens a panel per tool. The toolbox (the next
 * example) packages this: a toolbar plus ONE panel that shows the active tool.
 */
class ToolbarExample extends WebComponent {
    static readonly tagName: string = 'toolbar-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Toolbar';
    static readonly sourcePath: string = 'src/ui/toolbar/toolbar.ts';
    static readonly description: string =
        'A toolbar is only a bar of buttons: it holds no panel. On the left all of them are vertical, on the right all of them are horizontal. In both, the top left one shows what a page does with a toolbar: for each tool it makes a panel of its own, opens it with the button, and closes the others when one opens (the Toolbox below does that with a single panel). Tab enters a toolbar once; arrow keys, Home and End move inside it, and the top right one has a disabled button, which is skipped.';

    html(): string {
        const { tagName: shell } = ToolbarShellExample;

        return `
            <div class="pair">
                <div>
                    <small>Vertical toolbars. The top left one opens a panel per tool, beside it.</small>
                    <${shell} orientation="vertical"></${shell}>
                </div>

                <div>
                    <small>Horizontal toolbars. The top left one opens a panel per tool, below it.</small>
                    <${shell} orientation="horizontal"></${shell}>
                </div>
            </div>
        `;
    }
}

customElements.define(ToolbarExample.tagName, ToolbarExample);

export { ToolbarExample, ToolbarShellExample };
