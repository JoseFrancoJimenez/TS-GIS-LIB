import type { ElemsRecord } from '@/components';
import type { Panel } from '@/ui/panel';
import type { Toolbar } from '@/ui/toolbar';

/** The side of the toolbar the panel opens on. The first one is the default. */
const TOOLBOX_PLACEMENTS = ['right', 'left', 'below', 'above'] as const;

type ToolboxPlacement = (typeof TOOLBOX_PLACEMENTS)[number];

/**
 * The edge of the toolbar the panel lines up with: for a panel beside it
 * (`left` or `right`), the top (`start`) or the bottom (`end`); for a panel
 * below or above it, the left (`start`) or the right (`end`). The first one is
 * the default.
 */
const TOOLBOX_ALIGNMENTS = ['start', 'end'] as const;

type ToolboxAlignment = (typeof TOOLBOX_ALIGNMENTS)[number];

/** A tool: a button in the toolbar, and what its panel shows. */
interface ToolboxTool {
    /** Names the tool for `active` and `removeTool()`. */
    id: string;
    /** Accessible name of the button, and header of the panel. */
    title: string;
    /** Icon classes of the button. */
    icon: string;
    /** What the panel shows. It stays in the page while the tool is closed. */
    content: HTMLElement;
    /** Width of the panel while this tool is active, such as `28rem`. */
    width?: string;
    /**
     * Tallest the content of the panel gets while this tool is active, such as
     * `20rem`. A taller content scrolls. Without it, the content is as tall as
     * it is.
     */
    maxHeight?: string;
    /** Classes added to the panel while this tool is active. */
    classNames?: string[];
}

/** Payload of the `toolchange` event. */
type ToolChangeDetail = { active: string | null };

/**
 * DOM elements managed by the Toolbox component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface ToolboxElements extends ElemsRecord {
    toolbar: Toolbar;
    panel: Panel;
}

export { TOOLBOX_PLACEMENTS, TOOLBOX_ALIGNMENTS };
export type {
    ToolboxPlacement,
    ToolboxAlignment,
    ToolboxTool,
    ToolChangeDetail,
    ToolboxElements,
};
