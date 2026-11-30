/** One thing the examples page shows. */
interface ExampleSection {
    /** Becomes the `data-elem` of the container the section renders into. */
    id: string;
    title: string;
    /**
     * Path, from the root of the repository, of the file of the component the
     * section shows (not of the example). The page prints it next to the
     * title. A section that does not show one component leaves it out.
     */
    sourcePath?: string;
    /** Plain text shown under the title. */
    description?: string;
    /**
     * Fills `container`. Listeners on anything outside it (the document)
     * should use `signal`, which aborts when the page is torn down.
     */
    render(container: HTMLElement, signal: AbortSignal): void;
}

export type { ExampleSection };
