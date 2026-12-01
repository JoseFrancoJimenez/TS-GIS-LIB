import type { EventsKey } from './olImports';

type MultiEventTarget = {
    on(types: string[], fn: () => void): EventsKey[];
};

export type { MultiEventTarget };
