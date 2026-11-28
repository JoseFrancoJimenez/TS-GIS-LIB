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

/** A long list of layers, to try a panel with more content than room. */
const createLayersList = (): HTMLElement => {
    const element = document.createElement('ul');
    element.className = 'clicks-list';
    for (let index = 1; index <= 40; index++) {
        const item = document.createElement('li');
        item.textContent = `Layer ${index}`;
        element.append(item);
    }
    return element;
};

/** Some lines of text, more than a small map has room for. */
const createInfoText = (): HTMLElement => {
    const element = document.createElement('div');
    for (let index = 1; index <= 12; index++) {
        const line = document.createElement('p');
        line.className = 'info-line';
        line.textContent = `Line ${index} of a panel that is placed against the map.`;
        element.append(line);
    }
    return element;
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

export {
    createHelpContent,
    createClicksList,
    createLayersList,
    createInfoText,
};
export type { ClicksList };
