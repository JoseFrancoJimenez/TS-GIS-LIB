const WARNINGS = {
    /** A node whose slot is not in the template is not added. */
    slotNotFound: (tag: string, slot: string, node: Node): string => {
        const child =
            node instanceof Element ? `<${node.localName}>` : 'a text node';
        const target = slot ? `slot "${slot}"` : 'default slot';
        return `<${tag}> has no ${target}: ${child} was not added.`;
    },
    /** A text node cannot say which slot it wants: only elements have `slot`. */
    textInNamedSlot: (tag: string, slot: string): string =>
        `<${tag}> cannot put a text node in slot "${slot}": only elements can name a slot. Wrap it in an element.`,
} as const;

export { WARNINGS };
