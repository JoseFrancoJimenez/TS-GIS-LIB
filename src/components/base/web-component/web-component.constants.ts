const WARNINGS = {
    slotNotFound: (tag: string, slot: string, node: Node): string => {
        const child =
            node instanceof Element ? `<${node.localName}>` : 'a text node';
        const target = slot ? `slot "${slot}"` : 'default slot';
        return `<${tag}> has no ${target}: ${child} was removed.`;
    },
} as const;

export { WARNINGS };
