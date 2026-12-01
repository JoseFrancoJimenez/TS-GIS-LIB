import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { Pill } from '@/ui/pill';

interface PillProblemsExampleElements extends ElemsRecord {
    problems: Pill;
    list: HTMLElement;
    add: Button;
    clear: Button;
}

export type { PillProblemsExampleElements };
