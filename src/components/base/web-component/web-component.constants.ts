const WARNINGS = {
    slotNotFound: (tag: string, slot: string, node: Node): string => {
        const child =
            node instanceof Element ? `<${node.localName}>` : 'a text node';
        const target = slot ? `slot "${slot}"` : 'default slot';
        return `<${tag}> has no ${target}: ${child} was removed.`;
    },
} as const;

/**
 * Class every component gets on its host, besides its own root class. The
 * base styles hang from it: see `web-component.css`.
 */
const BASE_CLASS = 'web-component';

export { WARNINGS, BASE_CLASS };
