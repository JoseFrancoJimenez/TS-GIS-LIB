import { Button } from '@/ui/buttons';
import type { LibMap } from '@/components/mapping/map.types';

/** What each button does to the map. */
const TOOLS = {
    home: {
        title: 'Home',
        icon: 'fa-solid fa-house',
        run: (map: LibMap) => map.zoomToHome(),
    },
    ottawa: {
        title: 'Ottawa',
        icon: 'fa-solid fa-landmark',
        run: (map: LibMap) => map.zoomTo(-75.6972, 45.4215, 11),
    },
    vancouver: {
        title: 'Vancouver',
        icon: 'fa-solid fa-water',
        run: (map: LibMap) => map.zoomTo(-123.1207, 49.2827, 11),
    },
};

type MapButtons = Record<keyof typeof TOOLS, Button>;

/**
 * Makes the buttons that move the map. A button does not know the map: this
 * function connects each one to it. Where they go is up to the toolbar config.
 */
const createMapButtons = (map: LibMap): MapButtons => {
    const buttons = {} as MapButtons;

    for (const [name, { title, icon, run }] of Object.entries(TOOLS)) {
        const button = new Button();
        button.title = title;
        button.icon = icon;
        button.addEventListener('click', () => run(map));
        buttons[name as keyof MapButtons] = button;
    }

    return buttons;
};

export { createMapButtons };
export type { MapButtons };
