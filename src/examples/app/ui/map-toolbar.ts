import { Button } from '@/ui/buttons';
import { Toolbar } from '@/ui/toolbar';
import type { LibMap } from '@/components/mapping/map.types';

/** What each button of the toolbar does to the map. */
const TOOLS: {
    title: string;
    icon: string;
    run: (map: LibMap) => void;
}[] = [
    {
        title: 'Home',
        icon: 'fa-solid fa-house',
        run: (map) => map.zoomToHome(),
    },
    {
        title: 'Ottawa',
        icon: 'fa-solid fa-landmark',
        run: (map) => map.zoomTo(-75.6972, 45.4215, 11),
    },
    {
        title: 'Vancouver',
        icon: 'fa-solid fa-water',
        run: (map) => map.zoomTo(-123.1207, 49.2827, 11),
    },
];

/**
 * Builds a vertical toolbar whose buttons move the map. The toolbar does not
 * know the map: this function connects each button to it.
 */
const createMapToolbar = (map: LibMap): Toolbar => {
    const toolbar = new Toolbar();
    toolbar.label = 'Map tools';

    for (const { title, icon, run } of TOOLS) {
        const button = new Button();
        button.title = title;
        button.icon = icon;
        button.addEventListener('click', () => run(map));
        toolbar.addContent(button);
    }

    return toolbar;
};

export { createMapToolbar };
