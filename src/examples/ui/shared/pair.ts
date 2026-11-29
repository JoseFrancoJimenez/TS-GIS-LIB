import './pair.css';

/** An example with a line above it that says what it shows. */
export const captioned = (
    caption: string,
    example: HTMLElement
): HTMLElement => {
    const wrapper = document.createElement('div');
    const text = document.createElement('small');
    text.textContent = caption;
    wrapper.append(text, example);
    return wrapper;
};

/** Two examples side by side (one under the other if the page is narrow). */
export const pair = (first: HTMLElement, second: HTMLElement): HTMLElement => {
    const row = document.createElement('div');
    row.className = 'pair';
    row.append(first, second);
    return row;
};
