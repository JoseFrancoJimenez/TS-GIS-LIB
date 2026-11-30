/**
 * The lines that say where to see an example: "see:", then the path of the file
 * of the example and, for a whole example, the path of the component it shows.
 * Paths are from the root of the repository.
 */
const seeFiles = (example: string, component?: string): string => `
    <small class="source-path">
        see:
        <span>example: ${example}</span>
        ${component ? `<span>component: ${component}</span>` : ''}
    </small>
`;

export { seeFiles };
