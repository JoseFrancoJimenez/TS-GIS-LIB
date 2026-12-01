import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import { GISApplicationExample } from './gis-application-example';
import { MapDefaults, OlLibMap } from '@/components/mapping';
import '@/ui/buttons';

try {
    const applicationElement = new GISApplicationExample();
    document.getElementById('app')!.appendChild(applicationElement);

    // The zoom buttons are the `ZoomControl` widget of the application.
    applicationElement.initialize(
        new OlLibMap({ ...MapDefaults.DEFAULT_MAP_CONFIG, zoomControl: false })
    );

    console.log('Application element created and mounted successfully');
} catch (error) {
    console.error('Could not initialize application:', error);
}
