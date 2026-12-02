/** What a source says when a load starts: of tiles, of images and of features. */
const LOAD_START_EVENTS = [
    'tileloadstart',
    'imageloadstart',
    'featuresloadstart',
];

/** What a source says when a load ends. */
const LOAD_END_EVENTS = ['tileloadend', 'imageloadend', 'featuresloadend'];

/** What a source says when a load fails. */
const LOAD_ERROR_EVENTS = [
    'tileloaderror',
    'imageloaderror',
    'featuresloaderror',
];

/** What a vector source says when it is emptied: the loads it waited for are over. */
const CLEAR_EVENTS = ['clear'];

/** The extent that asks a source for all its features. */
const FULL_EXTENT = [-Infinity, -Infinity, Infinity, Infinity];

/** How long a load can take before it is given up, in milliseconds. */
const LOAD_TIMEOUT_MS = 60000;

export {
    LOAD_START_EVENTS,
    LOAD_END_EVENTS,
    LOAD_ERROR_EVENTS,
    CLEAR_EVENTS,
    FULL_EXTENT,
    LOAD_TIMEOUT_MS,
};
