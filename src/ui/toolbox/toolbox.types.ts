import type { ElemsRecord } from '@/components';
import type { Panel } from '@/ui/panel';
import type { Toolbar } from '@/ui/toolbar';

/** The side of the toolbar the panel opens on. The first one is the default. */
const TOOLBOX_PLACEMENTS = ['right', 'left', 'below', 'above'] as const;

type ToolboxPlacement = (typeof TOOLBOX_PLACEMENTS)[number];

/**
 * The edge of the toolbar the panel lines up with: top or bottom for a panel
 * beside it, left or right for one below or above. The first is the default.
 */
const TOOLBOX_ALIGNMENTS = ['start', 'end'] as const;

type ToolboxAlignment = (typeof TOOLBOX_ALIGNMENTS)[number];

/**
 * A tool: a button in the toolbar and, if it has `content`, what the panel
 * shows when it is active. The caller builds the button and the content.
 */
interface ToolboxTool {
    /** Names the tool for `active` and `removeTool()`. */
    id: string;
    /** Header of the panel while this tool is active (only for a tool with `content`). */
    title?: string;
    /** The button in the toolbar: any button. The toolbox listens to its `click` and sets nothing on it. */
    button: HTMLElement;
    /** What the panel shows; it stays in the page while closed. Without it the tool is an action: its button opens nothing. */
    content?: HTMLElement;
}

/** Payload of the `toolchange` event. */
type ToolChangeDetail = { active: string | null };

/** Payload of the `toolclick` event: the `id` of the tool whose button was clicked. */
type ToolClickDetail = { id: string };

/**
 * DOM elements managed by the Toolbox component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface ToolboxElements extends ElemsRecord {
    toolbar: Toolbar;
    panel: Panel;
}

export { TOOLBOX_PLACEMENTS, TOOLBOX_ALIGNMENTS };
/** What the toolbox keeps of each tool. */
interface ToolEntry {
    title: string | undefined;
    button: HTMLElement;
    /**
     * Holds the tool's content in the panel; hidden unless it is active.
     * An action has none.
     */
    wrapper: HTMLElement | null;
}

export type {
    ToolboxPlacement,
    ToolboxAlignment,
    ToolboxTool,
    ToolChangeDetail,
    ToolClickDetail,
    ToolboxElements,
    ToolEntry,
};
