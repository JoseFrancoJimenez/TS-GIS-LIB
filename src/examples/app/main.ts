import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import { appConfig } from './config';
import { GISApplicationExample } from './gis-application-example';
import { AppMap } from './map';
import { AppState } from './state';
import { MapDefaults } from '@/components/mapping';
import '@/ui/buttons';

try {
    // The state first: the widgets and the map show what is in it.
    AppState.initializeLayers(appConfig.layers);

    const applicationElement = new GISApplicationExample();
    document.getElementById('app')!.appendChild(applicationElement);

    // The zoom buttons are the `ZoomControl` widget of the application.
    applicationElement.initialize(
        new AppMap({ ...MapDefaults.DEFAULT_MAP_CONFIG, zoomControl: false })
    );

    console.log('Application element created and mounted successfully');
} catch (error) {
    console.error('Could not initialize application:', error);
}
