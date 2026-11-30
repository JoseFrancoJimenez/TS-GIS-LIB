/** A button that moves the map to a place. */
interface MapTool {
    title: string;
    icon: string;
    longitude: number;
    latitude: number;
    zoom: number;
}

export type { MapTool };
