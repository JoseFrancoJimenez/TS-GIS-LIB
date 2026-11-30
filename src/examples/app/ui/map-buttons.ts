import { OTTAWA, VANCOUVER } from './map-buttons.constants';
import type { MapTool } from './map-buttons.types';
import type { LibMap } from '@/components/mapping';
import { Button } from '@/ui/buttons';
import { HomeButton } from '@/widgets/homeButton';

/** The button of a tool: it does not know the map, this connects it to it. */
const createMapButton = (
    map: LibMap,
    { title, icon, longitude, latitude, zoom }: MapTool
): Button => {
    const onClick = (): void => map.zoomTo(longitude, latitude, zoom);

    const button = new Button().configure({ title, icon });
    button.addEventListener('click', onClick);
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
