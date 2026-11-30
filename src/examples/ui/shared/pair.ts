import './pair.css';

/** An example with a line above it that says what it shows. */
const captioned = (caption: string, example: HTMLElement): HTMLElement => {
    const wrapper = document.createElement('div');
    const text = document.createElement('small');
    text.textContent = caption;
    wrapper.append(text, example);
    return wrapper;
};

/** Two examples side by side (one under the other if the page is narrow). */
const pair = (first: HTMLElement, second: HTMLElement): HTMLElement => {
    const row = document.createElement('div');
    row.className = 'pair';
    row.append(first, second);
    return row;
};

/** One example on its own in a row, as wide as one of the two of a pair. */
const single = (caption: string, example: HTMLElement): HTMLElement => {
    const row = document.createElement('div');
    row.className = 'pair';
    row.append(captioned(caption, example));
    return row;
};

export { captioned, pair, single };
