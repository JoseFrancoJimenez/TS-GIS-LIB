/**
 * What the examples page needs of an example, which is a web component: the
 * tag to put in the page, and the texts of its heading.
 */
interface ExampleComponent {
    new (): HTMLElement;
    readonly tagName: string;
    readonly title: string;
    /**
     * Path, from the root of the repository, of the file of the component the
     * example shows (not of the example). The page prints it next to the
     * title. An example that does not show one component leaves it out.
     */
    readonly sourcePath?: string;
    /** Plain text shown under the title. */
    readonly description?: string;
}

export type { ExampleComponent };
