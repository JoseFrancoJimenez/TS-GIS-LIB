import type { EventsKey } from '../ol-imports';

type MultiEventTarget = {
    on(types: string[], fn: () => void): EventsKey[];
};

export type { MultiEventTarget };
