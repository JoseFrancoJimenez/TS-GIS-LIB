import './event-log.css';
import { ToggleButton } from '@/ui/buttons';
import { DragButton } from '@/widgets/dragButton';
import type { Panel } from '@/ui/panel';
import type { Pill } from '@/ui/pill';
import type { Switch } from '@/ui/switch';
import type { ToolChangeDetail } from '@/ui/toolbox';
import type { ExampleSection } from '../section.types';

/**
 * Writes down the events the other sections dispatch. It listens on the
 * document, so the sections do not know it exists.
 */
export const eventLogSection: ExampleSection = {
    id: 'event-log',
    title: 'Events',
    render(container, signal) {
        const log = document.createElement('div');
        log.className = 'log';
        log.setAttribute('aria-live', 'polite');
        container.append(log);

        const write = (message: string): void => {
            const line = document.createElement('div');
            line.textContent = message;
            log.append(line);
            log.scrollTop = log.scrollHeight;
        };

        document.addEventListener(
            'openchange',
            (event) => {
                const panel = event.target as Panel;
                write(`panel "${panel.label}": open=${panel.open}`);
            },
            { signal }
        );

        document.addEventListener(
            'toolchange',
            (event) => {
                const { active } = (event as CustomEvent<ToolChangeDetail>)
                    .detail;
                write(`toolbox: active=${active ?? 'none'}`);
            },
            { signal }
        );

        document.addEventListener(
            'expandedchange',
            (event) => {
                const pill = event.target as Pill;
                write(`pill "${pill.text}": expanded=${pill.expanded}`);
            },
            { signal }
        );

        // The name of a button or switch: its text, or its title when it only
        // has an icon.
        const nameOf = (element: HTMLElement): string =>
            element.getAttribute('text') || element.title;

        // One delegated listener: `change` bubbles from every toggle, drag
        // button and switch.
        document.addEventListener(
            'change',
            (event) => {
                const target = event.target;

                // The switch's change comes from its inner input, so look for
                // the host.
                const switchHost =
                    target instanceof Element
                        ? target.closest<Switch>('switch-component')
                        : null;

                if (switchHost) {
                    write(
                        `switch "${nameOf(switchHost)}": checked=${switchHost.checked}`
                    );
                } else if (target instanceof ToggleButton) {
                    // A tool of a toolbox is a toggle that the toolbox's click
                    // opens: its `toolchange`, above, already says it.
                    if (
                        target.closest('toolbox-component > toolbar-component')
                    ) {
                        return;
                    }
                    write(
                        `toggle "${nameOf(target)}": pressed=${target.pressed}`
                    );
                } else if (
                    target instanceof DragButton &&
                    event instanceof CustomEvent
                ) {
                    const { left, top } = event.detail;
                    write(`drag "${nameOf(target)}": left=${left}, top=${top}`);
                }
            },
            { signal }
        );
    },
};
