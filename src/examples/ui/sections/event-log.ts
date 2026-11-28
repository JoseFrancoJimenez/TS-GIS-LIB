import { DisclosureButton, DragButton, ToggleButton } from '@/ui/buttons';
import type { Panel } from '@/ui/panel';
import type { Switch } from '@/ui/switch';
import type { ToolChangeDetail } from '@/ui/toolbox';
import type { ExampleSection } from './section.types';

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

        // One delegated listener: `change` bubbles from every toggle,
        // disclosure and switch.
        document.addEventListener(
            'change',
            (event) => {
                const target = event.target;
                const name =
                    (target as HTMLElement).getAttribute?.('text') ??
                    'icon only';

                // The switch's change comes from its inner input, so look for
                // the host.
                const switchHost =
                    target instanceof Element
                        ? target.closest<Switch>('switch-component')
                        : null;

                if (switchHost) {
                    const label =
                        switchHost.getAttribute('text') ?? switchHost.title;
                    write(`switch "${label}": checked=${switchHost.checked}`);
                } else if (target instanceof ToggleButton) {
                    write(`toggle "${name}": pressed=${target.pressed}`);
                } else if (target instanceof DisclosureButton) {
                    write(`disclosure "${name}": expanded=${target.expanded}`);
                } else if (
                    target instanceof DragButton &&
                    event instanceof CustomEvent
                ) {
                    const { left, top } = event.detail;
                    write(`drag "${name}": left=${left}, top=${top}`);
                }
            },
            { signal }
        );
    },
};
