import './ui-examples.css';
import { SECTIONS } from './sections';
import { GISApplication } from '@/components';
import '@/ui/buttons';
import '@/ui/switch';

/**
 * The UI examples page. It extends `GISApplication` for its layout and `elems`
 * but never calls `initialize()`, because there is no map: the toolbar example
 * uses a map shell on its own.
 *
 * Each example is a web component. The page puts them in its template as the
 * example application puts the map shell (`<${MapUIShell.tagName}>`): one tag
 * for each example in `SECTIONS`, under its title.
 */
class UIExamplesApp extends GISApplication {
    static readonly tagName: string = 'ui-examples-app';

    /** A block for each example: its title, what it says and its tag. */
    html(): string {
        const sections = SECTIONS.map(
            ({ tagName, title, sourcePath, description }) => `
                <section>
                    <h2>${title}${sourcePath ? ` <small class="source-path">see: ${sourcePath}</small>` : ''}</h2>
                    ${description ? `<p>${description}</p>` : ''}
                    <${tagName}></${tagName}>
                </section>`
        ).join('');

        return `<h1>UI components</h1>${sections}`;
    }
}

customElements.define(UIExamplesApp.tagName, UIExamplesApp);

export { UIExamplesApp };
