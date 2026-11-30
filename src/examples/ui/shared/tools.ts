import { Button, ToggleButton } from '@/ui/buttons';
import type { Toolbox, ToolboxTool } from '@/ui/toolbox';

/**
 * A tool that opens the panel of a toolbox. Its button is a toggle, which the
 * toolbox does not touch: see `pressActiveTool()`.
 */
const panelTool = (
    id: string,
    title: string,
    icon: string,
    content: HTMLElement
): ToolboxTool => {
    const button = new ToggleButton();
    button.title = title;
    button.icon = icon;
    return { id, title, button, content };
};

/**
 * A tool that opens nothing. Whoever builds it listens to its `button`.
 */
const actionTool = (id: string, title: string, icon: string): ToolboxTool => {
    const button = new Button();
    button.title = title;
    button.icon = icon;
    return { id, title, button };
};

/**
 * Shows which tool is open. The toolbox sets nothing on its buttons, so the
 * page, which made them, presses the toggle of the active tool and releases
 * the others by following `toolchange`. (A toggle flips itself when it is
 * clicked; this keeps it right when the tool is closed some other way.)
 */
const pressActiveTool = (toolbox: Toolbox, tools: ToolboxTool[]): void => {
    const onToolChange = (): void => {
        for (const { id, button, content } of tools) {
            if (content) {
                (button as ToggleButton).pressed = id === toolbox.active;
            }
        }
    };

    toolbox.addEventListener('toolchange', onToolChange);
};

export { panelTool, actionTool, pressActiveTool };
