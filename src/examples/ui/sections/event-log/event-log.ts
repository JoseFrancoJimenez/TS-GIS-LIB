import './event-log.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { ToggleButton } from '@/ui/buttons';
import type { Panel } from '@/ui/panel';
import type { Pill } from '@/ui/pill';
import type { Switch } from '@/ui/switch';
import type { ToolChangeDetail } from '@/ui/toolbox';
import { DragButton } from '@/widgets/dragButton';

/** The name of a button or switch: its text, or its title when it only has an icon. */
const nameOf = (element: HTMLElement): string =>
    element.getAttribute('text') || element.title;

/**
 * What a `change` that reached the document says, or `null` when it says
 * nothing: it comes from a switch, a toggle or a drag button.
 */
const describeChange = (event: Event): string | null => {
    const target = event.target;

    // The switch's change comes from its inner input, so look for the host.
    const switchHost =
        target instanceof Element
            ? target.closest<Switch>('switch-component')
            : null;

    if (switchHost) {
        return `switch "${nameOf(switchHost)}": checked=${switchHost.checked}`;
    }

    if (target instanceof ToggleButton) {
        // A tool of a toolbox is a toggle that the toolbox's click opens: its
        // `toolchange` already says it.
        if (target.closest('toolbox-component > toolbar-component'))
            return null;
        return `toggle "${nameOf(target)}": pressed=${target.pressed}`;
    }

    if (target instanceof DragButton && event instanceof CustomEvent) {
        const { left, top } = event.detail;
        return `drag "${nameOf(target)}": left=${left}, top=${top}`;
    }

    return null;
};

interface EventLogExampleElements extends ElemsRecord {
    log: HTMLElement;
}

/**
 * Writes down the events the other examples dispatch. It listens on the
 * document, so the examples do not know it exists, and stops listening when it
 * leaves the page (`abortSignal`).
 */
class EventLogExample extends WebComponent<EventLogExampleElements> {
    static readonly tagName: string = 'event-log-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'event-log-example',
    ];
    static readonly title: string = 'Events';
    static readonly examplePath: string =
        'src/examples/ui/sections/event-log/event-log.ts';

    /** Listens to the events of the other examples. */
    afterRender(): void {
        const options = { signal: this.abortSignal };

        document.addEventListener('openchange', this.#onOpenChange, options);
        document.addEventListener('toolchange', this.#onToolChange, options);
        document.addEventListener(
            'expandedchange',
            this.#onExpandedChange,
            options
        );
        // One delegated listener: `change` bubbles from every toggle, drag
        // button and switch.
        document.addEventListener('change', this.#onChange, options);
    }

    /** Stops listening to the document. */
    disconnectedCallback(): void {
        this.cleanup();
    }

    html(): string {
        return `<div class="log" aria-live="polite" data-elem="log"></div>`;
    }

    #write(message: string): void {
        const { log } = this.elems;

        const line = document.createElement('div');
        line.textContent = message;
        log.append(line);
        log.scrollTop = log.scrollHeight;
    }

    #onOpenChange = (event: Event): void => {
        const panel = event.target as Panel;
        this.#write(`panel "${panel.label}": open=${panel.open}`);
    };

    #onToolChange = (event: Event): void => {
        const { active } = (event as CustomEvent<ToolChangeDetail>).detail;
        this.#write(`toolbox: active=${active ?? 'none'}`);
    };

    #onExpandedChange = (event: Event): void => {
        const pill = event.target as Pill;
        this.#write(`pill "${pill.text}": expanded=${pill.expanded}`);
    };

    #onChange = (event: Event): void => {
        const message = describeChange(event);
        if (message) this.#write(message);
    };
}

customElements.define(EventLogExample.tagName, EventLogExample);

export { EventLogExample };
