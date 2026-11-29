import type { LibMap } from '@/components/mapping/map.types';
import { Button } from '@/ui/buttons';
import { HomeButton } from '@/widgets/homeButton';

/** A button that moves the map. */
interface MapTool {
    title: string;
    icon: string;
    run: (map: LibMap) => void;
}

const OTTAWA: MapTool = {
    title: 'Ottawa',
    icon: 'fa-solid fa-landmark',
    run: (map) => map.zoomTo(-75.6972, 45.4215, 11),
};

const VANCOUVER: MapTool = {
    title: 'Vancouver',
    icon: 'fa-solid fa-water',
    run: (map) => map.zoomTo(-123.1207, 49.2827, 11),
};

/** The button of a tool: it does not know the map, this connects it to it. */
const createMapButton = (
    map: LibMap,
    { title, icon, run }: MapTool
): Button => {
    const button = new Button();
    button.title = title;
    button.icon = icon;
    button.addEventListener('click', () => run(map));
    return button;
};

/**
 * The home button is a widget of the library: it only needs the map it sends
 * home. The other two are made here, from what they do.
 */
const createHomeButton = (map: LibMap): HomeButton => {
    const home = new HomeButton();
    home.map = map;
    return home;
};

/** The buttons that move the map, by name. */
const createMapButtons = (
    map: LibMap
): { home: HomeButton; ottawa: Button; vancouver: Button } => ({
    home: createHomeButton(map),
    ottawa: createMapButton(map, OTTAWA),
    vancouver: createMapButton(map, VANCOUVER),
});

export { createMapButtons };
