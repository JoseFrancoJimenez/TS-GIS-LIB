import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@/ui/buttons';
import { OlLibMap } from '@/components/mapping/openLayers/olLibMap';
import { DEFAULT_MAP_CONFIG } from '@/components/mapping/map-defaults';
import { GISApplicationExample } from './gis-application-example';

try {
    const applicationElement = new GISApplicationExample();
    document.getElementById('app')!.appendChild(applicationElement);

    applicationElement.initialize(new OlLibMap(DEFAULT_MAP_CONFIG));

    console.log('Application element created and mounted successfully');
} catch (error) {
    console.error('Could not initialize application:', error);
}
