import './panel-contents.css';
import {
    HELP_TEXT,
    INFO_LINES,
    LAYERS_LIST_LENGTH,
} from './panel-contents.constants';

/** What the help panel says. */
const createHelpContent = (): HTMLElement => {
    const help = document.createElement('p');
    help.className = 'help-content';
    help.textContent = HELP_TEXT;
    return help;
};

/** A long list of layers, to try a panel with more content than room. */
const createLayersList = (): HTMLElement => {
    const element = document.createElement('ul');
    element.className = 'clicks-list';
    for (let index = 1; index <= LAYERS_LIST_LENGTH; index++) {
        const item = document.createElement('li');
        item.textContent = `Layer ${index}`;
        element.append(item);
    }
    return element;
};

/** Some lines of text, more than a small map has room for. */
const createInfoText = (): HTMLElement => {
    const element = document.createElement('div');
    for (let index = 1; index <= INFO_LINES; index++) {
        const line = document.createElement('p');
        line.className = 'info-line';
        line.textContent = `Line ${index} of a panel that is placed against the map.`;
        element.append(line);
    }
    return element;
};

export { createHelpContent, createLayersList, createInfoText };
