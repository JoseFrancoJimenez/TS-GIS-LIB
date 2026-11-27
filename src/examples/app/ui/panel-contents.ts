import './panel-contents.css';

interface ClicksList {
    element: HTMLElement;
    /** Adds a line, newest first. */
    addClick(text: string): void;
}

/** What the help panel says. */
const createHelpContent = (): HTMLElement => {
    const help = document.createElement('p');
    help.className = 'help-content';
    help.textContent =
        'Click the map to see the coordinates. Use the buttons of the other toolbar to jump to a place.';
    return help;
};

/** The list the clicks panel shows. It has no limit. */
const createClicksList = (): ClicksList => {
    const element = document.createElement('ol');
    element.className = 'clicks-list';

    const placeholder = document.createElement('li');
    placeholder.textContent = 'No clicks yet';
    element.append(placeholder);

    return {
        element,
        addClick(text) {
            placeholder.remove();
            const item = document.createElement('li');
            item.textContent = text;
            element.prepend(item);
        },
    };
};

export { createHelpContent, createClicksList };
export type { ClicksList };
