import type { Place } from './typeahead.types';

/** The places the second typeahead searches. */
const PLACES: Place[] = [
    { name: 'Paris', country: 'France' },
    { name: 'Parma', country: 'Italy' },
    { name: 'Parkland', country: 'Canada' },
    { name: 'London', country: 'United Kingdom' },
    { name: 'Lisbon', country: 'Portugal' },
    { name: 'Lima', country: 'Peru' },
    { name: 'Lagos', country: 'Nigeria' },
    { name: 'Madrid', country: 'Spain' },
    { name: 'Marseille', country: 'France' },
    { name: 'Milan', country: 'Italy' },
    { name: 'Munich', country: 'Germany' },
    { name: 'Manchester', country: 'United Kingdom' },
];

/** The layers the first and the third typeahead search. */
const LAYER_NAMES: string[] = [
    'Roads',
    'Railways',
    'Airports',
    'Rivers',
    'Lakes',
    'Buildings',
    'Power lines',
];

export { PLACES, LAYER_NAMES };
