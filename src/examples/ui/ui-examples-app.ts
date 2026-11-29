import './ui-examples.css';
import '@/ui/buttons';
import '@/ui/switch';
import { GISApplication } from '@/components';
import { SECTIONS } from './sections';

/**
 * The UI examples page. It extends `GISApplication` for its layout and `elems`
 * but never calls `initialize()`, because there is no map: the toolbar section
 * uses a map shell on its own.
 *
 * It renders one block per section in `SECTIONS`, each in its own container,
 * and asks the section to fill it.
 */
class UIExamplesApp extends GISApplication {
    static readonly tagName = 'ui-examples-app';

    afterRender(): void {
        super.afterRender();
        for (const section of SECTIONS) {
            section.render(this.elems[section.id], this.abortSignal);
        }
    }

    disconnectedCallback(): void {
        this.cleanup();
    }

    html(): string {
        const sections = SECTIONS.map(
            ({ id, title, sourcePath, description }) => `
                <section>
                    <h2>${title}${sourcePath ? ` <small class="source-path">see: ${sourcePath}</small>` : ''}</h2>
                    ${description ? `<p>${description}</p>` : ''}
                    <div data-elem="${id}"></div>
                </section>`
        ).join('');

        return `<h1>UI components</h1>${sections}`;
    }
}

customElements.define(UIExamplesApp.tagName, UIExamplesApp);

export { UIExamplesApp };
