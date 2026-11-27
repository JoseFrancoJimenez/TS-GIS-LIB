/** One thing the examples page shows. */
export interface ExampleSection {
    /** Becomes the `data-elem` of the container the section renders into. */
    id: string;
    title: string;
    /** Plain text shown under the title. */
    description?: string;
    /**
     * Fills `container`. Listeners on anything outside it (the document)
     * should use `signal`, which aborts when the page is torn down.
     */
    render(container: HTMLElement, signal: AbortSignal): void;
}
