import '../../shared/pair.css';
import { ToolbarShellExample } from './shell';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Two map shells (with no map), side by side, with a toolbar in each corner:
 * all vertical in one, all horizontal in the other. A toolbar is only a bar of
 * buttons: it has no panel. In both shells the top left toolbar shows what a
 * composer does with one: it opens a panel per tool. The toolbox (the next
 * example) packages this: a toolbar plus ONE panel that shows the active tool.
 * The shell is a web component of its own, `shell.ts`, put in the markup here
 * twice.
 */
class ToolbarExample extends WebComponent {
    static readonly tagName: string = 'toolbar-example';
    static readonly rootClass: RootClasses = ['ui-example', 'toolbar-example'];
    static readonly title: string = 'Toolbar';
    static readonly sourcePath: string = 'src/ui/toolbar/toolbar.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/toolbar/toolbar.ts';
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

export { ToolbarExample };
