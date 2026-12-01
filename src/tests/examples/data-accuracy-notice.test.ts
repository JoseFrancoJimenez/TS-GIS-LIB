// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Pill } from '@/ui/pill';
import { DataAccuracyNotice } from '../../examples/app/ui/data-accuracy-notice';

const create = (): { notice: DataAccuracyNotice; pill: Pill } => {
    const notice = document.body.appendChild(new DataAccuracyNotice());
    return { notice, pill: notice.querySelector(Pill.tagName) as Pill };
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('DataAccuracyNotice', () => {
    it('is a pill that starts expanded', () => {
        const { pill } = create();

        expect(pill).toBeInstanceOf(Pill);
        expect(pill.expanded).toBe(true);
    });

    it('says that the data may not be exact, as a note', () => {
        const { pill } = create();
        const note = pill.querySelector('[role="note"]');

        expect(note?.textContent).toContain('may not be exact');
    });

    it('gives the pill and its two buttons names', () => {
        const { pill } = create();

        expect(pill.text).toBe('Data accuracy notice');
        expect(pill.expandLabel).toBe('Expand data accuracy notice');
        expect(pill.collapseLabel).toBe('Collapse data accuracy notice');
    });

    it('is collapsed to the pill by the user, and expands from it', () => {
        const { pill } = create();

        pill.elems.collapse.elems.control.click();
        expect(pill.expanded).toBe(false);

        pill.elems.pill.elems.control.click();
        expect(pill.expanded).toBe(true);
    });
});
