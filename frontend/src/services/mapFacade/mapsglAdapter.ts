import type { MapConfig, MapMarker, Route } from './index';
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
function toGL(coord: [number, number]): [number, number] { 
  return [coord[1], coord[0]]; 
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
          console.error('Error adding base layer to map:', e);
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
            console.error('Error in onLoad after map loaded:', e);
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
          } catch (e) {
            // Игнорируем ошибки
          }
        }, 500);
      }
    }
  } catch (e) {
    console.error('MapsGL initialization error:', e);
    throw e;
  }

  // API функции
  function addMarker(m: MapMarker) {
    if (!map || !m.id) return;
    
    try {
      // Удаляем старый маркер, если есть
      if (markers.has(m.id)) {
        const oldMarker = markers.get(m.id);
        if (oldMarker && (oldMarker as any).markerInstance) {
          try {
            (oldMarker as any).markerInstance.remove();
          } catch {}
        }
        markers.delete(m.id);
      }

      // Проверяем, что координаты определены
      if (m.lat === undefined || m.lon === undefined) {
        console.warn('MapsGL: Marker missing coordinates', m);
        return;
      }
      
      const coordGL = toGL([m.lat, m.lon]);
      const win: any = window as any;
      const MapGL = win.mapgl || win.mapboxgl || win.maplibregl;
      
      if (!MapGL?.Marker) {
        console.warn('MapsGL: MapGL.Marker not available');
        return;
      }

      // Создаём каплевидный маркер с категорией
      const createElement = (marker: MapMarker): HTMLElement => {
        // Для маркеров маршрута используем специальный цвет и букву
        let categoryColor: string;
        let displayContent: string;
        
        if ((marker as any).routeMarker === 'start') {
          categoryColor = '#10B981';
          displayContent = 'A';
        } else if ((marker as any).routeMarker === 'end') {
          categoryColor = '#10B981';
          displayContent = 'B';
        } else {
          categoryColor = getCategoryColor(marker.category || 'other');
          const faIconName = getFontAwesomeIconName(marker.category || 'other');
          displayContent = `<i class="fas ${faIconName}"></i>`;
        }
        
        const [w, h] = marker.iconSize || [34, 44];
        
        const el = document.createElement('div');
        el.title = marker.title || '';
        el.style.cursor = 'pointer';
        el.style.zIndex = '100000';
        el.style.position = 'relative';
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.pointerEvents = 'auto';
        el.style.userSelect = 'none';
        (el.style as any).willChange = 'transform';
        
        // Конвертируем HEX цвет в более светлый для нижней части градиента
        const hexToRgb = (hex: string) => {
          const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
          return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
          } : { r: 255, g: 170, b: 170 };
        };
        const rgb = hexToRgb(categoryColor);
        const topColor = categoryColor;
        const bottomColor = `rgb(${Math.min(255, rgb.r + 100)}, ${Math.min(255, rgb.g + 100)}, ${Math.min(255, rgb.b + 100)})`;
        
        const markerId = (m.id || Math.random().toString(36).substr(2, 9)).replace(/[^a-z0-9]/gi, '');
        const gradientId = `grad-${markerId}`;
        const filterId = `shadow-${markerId}`;
        
        // Создаём SVG каплевидный маркер
        el.innerHTML = `
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
          <svg width="${w}" height="${h}" viewBox="-3 -3 50 74" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="50%" stop-color="${topColor}"/>
                <stop offset="100%" stop-color="${bottomColor}"/>
              </linearGradient>
              <filter id="${filterId}" x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000000" flood-opacity="0.3"/>
              </filter>
            </defs>
            <g filter="url(#${filterId})">
              <path d="M22 0 
                       C14 0, 0 8, 0 26 
                       C0 42, 14 56, 22 68 
                       C30 56, 44 42, 44 26 
                       C44 8, 30 0, 22 0 Z"
                    fill="url(#${gradientId})"
                    stroke="#000000"
                    stroke-width="2"/>
              <circle cx="22" cy="22" r="14" fill="white"/>
              <foreignObject x="8" y="8" width="28" height="28">
                <div xmlns="http://www.w3.org/1999/xhtml" style="
                  width: 100%;
                  height: 100%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  color: ${(marker as any).routeMarker ? categoryColor : '#000000'};
                  font-size: ${(marker as any).routeMarker ? '18px' : '16px'};
                  font-weight: ${(marker as any).routeMarker ? 'bold' : 'normal'};
                  font-family: Arial, sans-serif;
                ">
                  ${displayContent}
                </div>
              </foreignObject>
            </g>
          </svg>`;
        
        return el;
      };
      
      const element = createElement(m);
      const MARKER_HEIGHT = m.iconSize?.[1] || 44;
      const END_MARKER_Y_OFFSET = -MARKER_HEIGHT;
      const baseOffset = (m as any).routeMarker === 'start' 
        ? 0 
        : ((m as any).routeMarker === 'end' ? END_MARKER_Y_OFFSET : -40);
      
      const markerInstance = new MapGL.Marker({ 
        element,
        anchor: 'bottom',
        offset: [0, baseOffset]
      })
        .setLngLat(coordGL)
        .addTo(map);
      
      // Обработчик клика на маркер
      element.addEventListener('click', () => {
        const customEvent = new CustomEvent('marker-click', {
          detail: {
            marker: {
              id: m.id,
              latitude: m.lat,
              longitude: m.lon,
              title: m.title,
              category: m.category,
              description: (m as any).description
            },
            position: { x: 0, y: 0 },
            element: element
          }
        });
        window.dispatchEvent(customEvent);
      });
      
      // Сохраняем ссылку на маркер
      (element as any).__markerInstance = markerInstance;
      (element as any).__baseOffset = baseOffset;
      
      markers.set(m.id, { 
        id: m.id, 
        markerInstance: markerInstance,
        element: element
      } as any);
    } catch (e) {
      console.error('Error adding marker:', e);
    }
  }

  function removeMarker(id: string) {
    if (!map) return;
    try {
      const marker = markers.get(id);
      if (marker && (marker as any).markerInstance) {
        (marker as any).markerInstance.remove();
      }
      markers.delete(id);
    } catch {}
  }

  async function drawRoute(r: Route) {
    if (!map || !r) return;
    
    try {
      // Удаляем старый маршрут
      if (routeLayer) {
        try {
          if (map.getLayer('route')) map.removeLayer('route');
          if (map.getSource('route')) map.removeSource('route');
        } catch {}
        routeLayer = null;
      }

      // ПРИОРИТЕТ: используем сохранённую geometry из route_data, если она есть
      let points: [number, number][] = [];
      const routeData = (r as any).route_data;
      
      if (Array.isArray(routeData?.geometry) && routeData.geometry.length >= 2) {
        points = routeData.geometry;
      } else if (Array.isArray(r.points) && r.points.length >= 2) {
        points = r.points;
      } else {
        console.warn('⚠️ MapsGL: Нет валидной геометрии маршрута');
        return;
      }

      // Конвертируем координаты [lat, lon] → [lon, lat] для MapsGL
      const glCoords = points.map(p => toGL(p));
      
      const geojson = {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: glCoords
        }
      };

      if (!map.getSource('route')) {
        map.addSource('route', {
          type: 'geojson',
          data: geojson
        });
      } else {
        (map.getSource('route') as any).setData(geojson);
      }

      if (!map.getLayer('route')) {
        map.addLayer({
          id: 'route',
          type: 'line',
          source: 'route',
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': r.color || '#3B82F6',
            'line-width': 4,
            'line-opacity': 0.9
          }
        });
      }

      routeLayer = { id: 'route', source: 'route', layer: 'route' };
    } catch (e) {
      console.error('Error drawing route:', e);
    }
  }

  function clear() {
    if (!map) return;
    try {
      // Удаляем все маркеры
      markers.forEach((_, id) => {
        try {
          if (map.getLayer(`marker-${id}`)) map.removeLayer(`marker-${id}`);
          if (map.getSource(`marker-${id}`)) map.removeSource(`marker-${id}`);
        } catch {}
      });
      markers.clear();

      // Удаляем маршрут
      if (routeLayer) {
        try {
          if (map.getLayer('route')) map.removeLayer('route');
          if (map.getSource('route')) map.removeSource('route');
        } catch {}
        routeLayer = null;
      }
    } catch {}
  }

  function fitBounds(bounds: Array<[number, number]>, options?: any) {
    if (!map) return;
    try {
      if (Array.isArray(bounds) && bounds.length === 2) {
        const sw = toGL(bounds[0]);
        const ne = toGL(bounds[1]);
        const padding = options?.padding || 24;
        map.fitBounds([sw, ne], { padding });
      }
    } catch {}
  }

  function setView(center: [number, number], zoom?: number) {
    if (!map) return;
    try {
      const centerGL = toGL(center);
      map.setCenter(centerGL);
      if (zoom !== undefined) map.setZoom(zoom);
    } catch {}
  }

  function setBaseStyle(style: 'opentopo' | 'alidade' | 'osm') {
    baseStyle = style;
    // Перезагрузка стиля требует пересоздания карты, поэтому просто сохраняем
    // Реальная смена стиля будет при следующей инициализации
  }

  // Добавляем начальные маркеры и маршруты
  if (config.markers) {
    config.markers.forEach(m => addMarker(m));
  }
  if (config.routes && config.routes.length > 0) {
    drawRoute(config.routes[0]);
  }

  return {
    addMarker,
    removeMarker,
    drawRoute,
    clear,
    onClick: (cb) => { clickCb = cb; },
    fitBounds,
    setView,
    setCenter: setView,
    setBaseStyle
  };
}

