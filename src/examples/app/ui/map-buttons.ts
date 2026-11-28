import type { LibMap } from '@/components/mapping/map.types';
import { Button } from '@/ui/buttons';

/** A button that moves the map. */
interface MapTool {
    title: string;
    icon: string;
    run: (map: LibMap) => void;
}

const HOME: MapTool = {
    title: 'Home',
    icon: 'fa-solid fa-house',
    run: (map) => map.zoomToHome(),
};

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

/** The buttons that move the map, by name. */
const createMapButtons = (
    map: LibMap
): { home: Button; ottawa: Button; vancouver: Button } => ({
    home: createMapButton(map, HOME),
    ottawa: createMapButton(map, OTTAWA),
    vancouver: createMapButton(map, VANCOUVER),
});

export { createMapButtons };
