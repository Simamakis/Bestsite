import type { MapConfig, MapMarker, Route } from './IMapRenderer';
import { loadMapsGL } from '../mapsGLLoader';
import { API_KEYS } from '../../config/api';
import { getCategoryColor, getFontAwesomeIconName } from '../../constants/markerCategories';

type FacadeApi = {
  addMarker: (m: MapMarker) => void;
  removeMarker: (id: string) => void;
  drawRoute: (r: Route) => Promise<void>;
  clear: () => void;
  onClick: (cb: (coords: [number, number]) => void) => void;
  fitBounds?: (bounds: Array<[number, number]>, options?: any) => void;
  setView?: (center: [number, number], zoom?: number) => void;
  setCenter?: (center: [number, number], zoom?: number) => void;
  setBaseStyle?: (style: any) => void;
};

// For MapsGL-like libs (maplibre-gl/Mapbox GL style), coordinates are [lon, lat]
type MaybeGeo = { lat: number; lon: number } | [number, number];
function toGL(coord: MaybeGeo): [number, number] {
  const c: [number, number] = Array.isArray(coord) ? coord : [coord.lat, coord.lon];
  return [c[1], c[0]];
}

function fromGL(coord: [number, number]): [number, number] {
  return [coord[1], coord[0]];
}

export async function initializeMapsGL(container: HTMLElement, config: MapConfig): Promise<FacadeApi> {
  await loadMapsGL();
  
  const win: any = window as any;
  const MapGL = win.mapgl || win.mapboxgl || win.maplibregl;
  if (!MapGL) throw new Error('MapsGL library is not loaded');

  let map: any = null;
  const markers: Map<string, any> = new Map();
  let routeLayer: any = null;
  let clickCb: ((coords: [number, number]) => void) | null = null;
  let baseStyle: 'opentopo' | 'alidade' | 'osm' = (config as any).glBase || 'opentopo';
  let attributionAdded = false;

  // Инициализация карты
  try {
    if (MapGL.Map) {
      const centerGL = toGL(config.center || [55.751244, 37.618423]);
      const stadiaKey = (config as any).stadiaKey || (API_KEYS as any)?.STADIA_MAPS || (API_KEYS as any)?.STADIA;
      
      // Создаем базовый стиль карты в зависимости от baseStyle
      let initialStyle: any;
      if (baseStyle === 'alidade') {
        initialStyle = `https://tiles.stadiamaps.com/styles/alidade_smooth.json${stadiaKey ? `?api_key=${encodeURIComponent(stadiaKey)}` : ''}`;
      } else if (baseStyle === 'osm') {
        // Для OSM создаем стиль с тайлами сразу
        initialStyle = {
          version: 8,
          sources: {
            osmtiles: {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenStreetMap contributors'
            }
          },
          layers: [{
            id: 'osmtiles-raster',
            type: 'raster',
            source: 'osmtiles',
            minzoom: 0,
            maxzoom: 19
          }]
        };
      } else {
        // Для opentopo создаем базовый стиль с тайлами сразу
        initialStyle = {
          version: 8,
          sources: {
            opentopomap: {
              type: 'raster',
              tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenTopoMap, © OpenStreetMap contributors'
            }
          },
          layers: [{
            id: 'opentopomap-raster',
            type: 'raster',
            source: 'opentopomap',
            minzoom: 0,
            maxzoom: 19
          }]
        };
      }
      
      map = new MapGL.Map({
        container,
        style: initialStyle,
        center: centerGL,
        zoom: config.zoom || 11,
        attributionControl: false,
        transformRequest: (url: string) => {
          try {
            if (url.includes('tiles.stadiamaps.com') && stadiaKey && !url.includes('api_key=')) {
              const sep = url.includes('?') ? '&' : '?';
              return { url: `${url}${sep}api_key=${encodeURIComponent(stadiaKey)}` } as any;
            }
          } catch {}
          return { url } as any;
        }
      });

      // Обработчик клика
      map.on('click', (e: any) => {
        try {
          const p = e?.lngLat || e;
          if (!p) return;
          const latLng: [number, number] = [p.lat, p.lng];
          if (clickCb) clickCb(latLng);
        } catch {}
      });

      // Добавляем базовый слой после загрузки
      const onLoad = () => {
        try {
          // Убеждаемся, что карта действительно загружена
          if (!map || !map.getSource) return;
          
          if (baseStyle === 'opentopo') {
            if (!map.getSource('opentopomap')) {
              map.addSource('opentopomap', {
                type: 'raster',
                tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
                tileSize: 256
              });
              map.addLayer({ 
                id: 'opentopomap-raster', 
                type: 'raster', 
                source: 'opentopomap', 
                minzoom: 0, 
                maxzoom: 19 
              });
            }
          } else if (baseStyle === 'osm') {
            if (!map.getSource('osmtiles')) {
              map.addSource('osmtiles', {
                type: 'raster',
                tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
                tileSize: 256
              });
              map.addLayer({ 
                id: 'osmtiles-raster', 
                type: 'raster', 
                source: 'osmtiles', 
                minzoom: 0, 
                maxzoom: 19 
              });
            }
          }
          
          // Атрибуция
          if (!attributionAdded) {
            const text = baseStyle === 'alidade'
              ? '© Stadia Maps, © OpenMapTiles, © OpenStreetMap contributors'
              : (baseStyle === 'opentopo'
                ? '© OpenTopoMap, © OpenStreetMap contributors'
                : '© OpenStreetMap contributors');
            try { 
              map.addControl(new MapGL.AttributionControl({ compact: true, customAttribution: text })); 
            } catch {}
            attributionAdded = true;
          }
        } catch (e) {
        }
      };

      // Подписываемся на событие load
      map.on('load', () => {
        onLoad();
      });
      
      // Также подписываемся на событие style.load для надежности
      map.on('style.load', () => {
        onLoad();
      });
      
      // Если карта уже загружена, вызываем onLoad сразу
      if (map.loaded && map.loaded()) {
        // Небольшая задержка, чтобы убедиться, что карта полностью готова
        setTimeout(() => {
          try {
            onLoad();
          } catch (e) {
          }
        }, 100);
      } else {
        // Если карта еще не загружена, ждем события load
        // Дополнительная проверка через небольшую задержку на случай, если событие не сработало
        setTimeout(() => {
          try {
            if (map && map.loaded && map.loaded() && !map.getSource('opentopomap') && !map.getSource('osmtiles')) {
              onLoad();
            }
          } catch {}
        }, 500);
      }
    }
  } catch (e) {
    // ignore
  }

  return {
    addMarker: (m: MapMarker) => {},
    removeMarker: (id: string) => {},
    drawRoute: async (r: Route) => {},
    clear: () => {},
    onClick: (cb: (coords: [number, number]) => void) => { clickCb = cb; },
  };
}
