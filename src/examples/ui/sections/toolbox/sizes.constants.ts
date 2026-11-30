/** What the short tool says: its panel is as tall as this. */
const SHORT_TEXT =
    'Just a line. The panel keeps the default width and is as tall as this.';

/** The lines of the long list. */
const LIST_LINES = 30;

/** The rows of the wide table. */
const TABLE_ROWS = 20;

/** The options of the select of the form. */
const FORM_OPTIONS = ['One', 'Two', 'Three'];

/**
 * What each tool says of its own size, so that it can be checked against what
 * the panel does. The sizes are set in `sizes.css`: keep them in step.
 */
const SIZE_NOTES = {
    short: 'width: default · max-height: none',
    list: 'width: default · max-height: 8rem',
    table: 'width: 30rem · max-height: 12rem',
    form: 'width: 20rem · max-height: none',
    tall: 'width: 12rem · max-height: 20rem',
} as const;

export { SHORT_TEXT, LIST_LINES, TABLE_ROWS, FORM_OPTIONS, SIZE_NOTES };
