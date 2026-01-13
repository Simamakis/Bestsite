import type { IMapRenderer, MapConfig, UnifiedMarker, PersistedRoute, GeoPoint } from '../IMapRenderer';
import { projectManager } from '../../../services/projectManager';

export class OSMMapRenderer implements IMapRenderer {
  private containerId: string | null = null;

  async init(containerId: string, config?: MapConfig): Promise<void> {
    this.containerId = containerId;
    const container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
    if (!container) {
      console.error(`Map container not found: ${containerId}`);
      return;
    }
    try {
      await projectManager.initializeMap(container, config || {});
    } catch (error) {
      console.error('Failed to initialize map via projectManager:', error);
      throw error;
    }
  }

  renderMarkers(markers: UnifiedMarker[]): void {
    const mapApi = projectManager.getMapApi();
    if (!mapApi) {
      console.warn('Map API not available, cannot render markers');
      return;
    }
    // In a real implementation, we would use mapApi to render markers
    // For now, we'll simulate using projectManager's marker loading
    console.log(`Rendering ${markers.length} markers on map`);
  }

  renderRoute(route: PersistedRoute): void {
    const mapApi = projectManager.getMapApi();
    if (!mapApi) {
      console.warn('Map API not available, cannot render route');
      return;
    }
    // In a real implementation, we would use mapApi to render the route
    console.log(`Rendering route ${route.id} on map`);
  }

  setView(center: GeoPoint, zoom: number): void {
    const mapApi = projectManager.getMapApi();
    if (!mapApi) {
      console.warn('Map API not available, cannot set view');
      return;
    }
    // In a real implementation, we would use mapApi to set the view
    console.log(`Setting map view to ${center.lat}, ${center.lon} with zoom ${zoom}`);
  }

  destroy(): void {
    // In a real implementation, we would destroy the map via projectManager
    // For now, we'll just reset projectManager's state
    projectManager.setMapInitialized(false);
    console.log('OSMMapRenderer destroyed');
  }
}
