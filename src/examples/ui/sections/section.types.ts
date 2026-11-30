/**
 * What the examples page needs of an example, which is a web component: the
 * tag to put in the page, and the texts of its heading.
 */
interface ExampleComponent {
    new (): HTMLElement;
    readonly tagName: string;
    readonly title: string;
    /**
     * Path, from the root of the repository, of the file of the example itself.
     * The page prints it next to the title, so whoever reads the example finds
     * its code.
     */
    readonly examplePath: string;
    /**
     * Path, from the root of the repository, of the file of the component the
     * example shows. The page prints it after the path of the example. An
     * example that does not show one component leaves it out.
     */
    readonly sourcePath?: string;
    /** Plain text shown under the title. */
    readonly description?: string;
}

export type { ExampleComponent };
