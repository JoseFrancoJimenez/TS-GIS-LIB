/** How a badge looks: its colour says how much it matters. */
type BadgeTone = 'info' | 'warning' | 'error';

/**
 * A mark that says something about what it is next to, as an icon with a name.
 * The badges do not know what it is for: the page decides what to mark with it,
 * and says it in its own words.
 */
interface Badge {
    /** Unique among the badges of a group: how the page changes or removes it. */
    id: string;
    /** The classes of a Font Awesome icon, as in the button. */
    icon: string;
    /**
     * What the badge says: the name of the icon for assistive technology, and
     * its tooltip. The page gives it, in its language.
     */
    label: string;
    /** Its colour. Without one, the colour of the text, a little dimmed. */
    tone?: BadgeTone;
    /**
     * Whether the user can press it: it is a button, and the badges dispatch
     * `badgeclick` when it is pressed. What that does is up to the page. A badge
     * that is not clickable is only an image.
     */
    clickable?: boolean;
}

/** Payload of the `badgeclick` event: the badge that was pressed. */
type BadgeClickDetail = { badgeId: string };

export type { BadgeTone, Badge, BadgeClickDetail };
