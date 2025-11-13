import React, { useEffect, useState, Suspense } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { yandexMapsService } from '../yandexMapsService';
import type { MarkerData } from '../../types/marker';

// Типы, используемые в Planner
// MapMarker — совместимый тип поверх MarkerData с устаревшими alias lat/lon и дополнительными полями для popup
export type MapMarker = Partial<MarkerData> & {
  // ensure id exists for most usages in facade
  id: string;
  // backward-compatible aliases used in some places
  lat?: number;
  lon?: number;
  // Optional popup content for adapters that support DOM popups (Leaflet)
  popupHtml?: string;
  popupContainer?: HTMLElement;
  // allow extra fields to avoid tight coupling
  [key: string]: any;
};

export type Route = {
  id: string;
  points: Array<[number, number]>;
  color?: string;
};

export type MapConfig = {
  provider: 'yandex' | 'leaflet' | 'mapsgl';
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  routes?: Route[];
};

// Lazy импорт YandexMap — отложенная загрузка UI
const LazyYandexMap = React.lazy(() => import('../../components/YandexMap/YandexMap'));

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

// Внутреннее состояние фасада
const INTERNAL: {
  root?: Root | null;
  api?: FacadeApi | null;
  container?: HTMLElement | null;
  clickCb?: ((coords: [number, number]) => void) | null;
  routeGeometryCb?: ((coords: Array<[number, number]>) => void) | null;
  routeStatsCb?: ((stats: any) => void) | null;
  pendingCalls?: Array<() => void> | null;
} = {
  root: null,
  api: null,
  container: null,
  clickCb: null,
  routeGeometryCb: null,
  routeStatsCb: null,
  pendingCalls: [],
};

function flushPending() {
  try {
    const list = INTERNAL.pendingCalls || [];
    INTERNAL.pendingCalls = [];
    list.forEach(fn => {
      try { fn(); } catch (e) { /* ignore individual failure */ }
    });
  } catch (e) {}
}

function createFacadeApp(initialConfig: MapConfig, ready: (api: FacadeApi) => void) {
  // Компонент, который рендерит YandexMap и предоставляет API через ready()
  return function FacadeApp() {
    const [markers, setMarkers] = useState<MapMarker[]>(initialConfig.markers || []);
    const [routeLine, setRouteLine] = useState<Array<[number, number]> | null>(
      (initialConfig.routes && initialConfig.routes[0]) ? initialConfig.routes[0].points : null
    );
    const [center] = useState<[number, number]>(initialConfig.center || [55.76, 37.64]);
    const [zoom] = useState<number>(initialConfig.zoom || 10);

    useEffect(() => {
      const api: FacadeApi = {
        addMarker: (m) => setMarkers(prev => [...prev, m]),
        removeMarker: (id) => setMarkers(prev => prev.filter(p => p.id !== id)),
        drawRoute: async (r) => {
          try {
            // Пытаемся получить проложенную геометрию через yandexMapsService
            if (r && Array.isArray(r.points) && r.points.length > 1) {
              try {
                const geo = await yandexMapsService.getRoute(r.points.map(p => [p[1], p[0]] as [number, number]));
                // yandexMapsService возвращает [lon, lat] пары — приводим к [lat, lon]
                const normalized = geo.map(([lon, lat]) => [lat, lon] as [number, number]);
                setRouteLine(normalized);
                if (INTERNAL.routeGeometryCb) INTERNAL.routeGeometryCb(normalized);
              } catch (err) {
                // Фолбэк: используем переданные точки
                setRouteLine(r.points);
                if (INTERNAL.routeGeometryCb) INTERNAL.routeGeometryCb(r.points);
              }
            }
          } catch (e) {
            // ignore
          }
        },
        clear: () => { setMarkers([]); setRouteLine(null); },
        onClick: (cb) => { INTERNAL.clickCb = cb; }
      };

      INTERNAL.api = api;
      ready(api);

      return () => {
        INTERNAL.api = null;
      };
    }, []);

    // Обработчик клика передаёт координаты в фасад
    const handleMapClick = (coords: [number, number]) => {
      if (INTERNAL.clickCb) INTERNAL.clickCb(coords);
    };

    // Преобразуем маркеры в формат для YandexMap
    const yandexMarkers = markers.map(m => ({
      id: m.id,
      coordinates: [m.lat, m.lon] as [number, number],
      title: m.title || '',
      // Уточняем литеральный тип, чтобы TypeScript видел конкретную строку, а не string
      source: 'map-click' as const
    }));

    return (
      <Suspense fallback={<div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Загрузка карты...</div>}>
        <LazyYandexMap
          center={center}
          zoom={zoom}
          markers={yandexMarkers}
          onMapClick={handleMapClick}
          routeLine={routeLine || undefined}
          onMapReady={() => {/* noop: ready called via API ready */}}
          autoFitBounds={true}
        />
      </Suspense>
    );
  };
}

export const mapFacade = {
  async initializeMap(container: HTMLElement, config: MapConfig) {
    if (!container) throw new Error('Container element is required');
    // Если уже есть рут и это тот же контейнер — очистим
    // Если контейнер другой — это новая карта, очищаем старую только если она в другом контейнере
    if (INTERNAL.root && INTERNAL.container && INTERNAL.container !== container) {
      try { INTERNAL.root.unmount(); } catch {};
      INTERNAL.root = null;
      INTERNAL.container = null;
      INTERNAL.api = null;
    }
    // Если контейнер тот же — не очищаем, просто обновляем ссылку
    if (INTERNAL.container === container && INTERNAL.api) {
      // Карта уже инициализирована в этом контейнере, не переинициализируем
      return Promise.resolve();
    }

    INTERNAL.container = container;

    // Поддерживаем несколько провайдеров: 'yandex', 'leaflet', 'mapsgl'
    if (config.provider === 'leaflet') {
      // Динамически импортируем адаптер leaflet
      const mod = await import('./leafletAdapter');
      const api = await mod.initializeLeaflet(container, config as MapConfig);
      INTERNAL.api = api as FacadeApi;
      // flush any buffered calls
      flushPending();
      return Promise.resolve();
    }

    if (config.provider === 'mapsgl') {
      // Динамически импортируем адаптер MapsGL
      const mod = await import('./mapsglAdapter');
      const api = await mod.initializeMapsGL(container, config as MapConfig);
      INTERNAL.api = api as FacadeApi;
      // flush any buffered calls
      flushPending();
      return Promise.resolve();
    }

    // По умолчанию используем React‑компонент YandexMap (лениво)
    return new Promise<void>((resolve, reject) => {
      try {
        const App = createFacadeApp(config, (api) => {
          // api готов
          INTERNAL.api = api as FacadeApi;
          // flush any buffered calls
          flushPending();
          resolve();
        });
        const root = createRoot(container);
        INTERNAL.root = root;
        root.render(React.createElement(App));
      } catch (e) {
        reject(e);
      }
    });
  },
  addMarker(m: MapMarker) {
    if (!INTERNAL.api) {
      // Буферизуем вызов
      INTERNAL.pendingCalls = INTERNAL.pendingCalls || [];
      INTERNAL.pendingCalls.push(() => { try { if (INTERNAL.api) INTERNAL.api.addMarker(m); } catch {} });
      return;
    }
    INTERNAL.api.addMarker(m);
  },
  removeMarker(id: string) {
    if (!INTERNAL.api) {
      INTERNAL.pendingCalls = INTERNAL.pendingCalls || [];
      INTERNAL.pendingCalls.push(() => { try { if (INTERNAL.api) INTERNAL.api.removeMarker(id); } catch {} });
      return;
    }
    INTERNAL.api.removeMarker(id);
  },
  async drawRoute(r: Route) {
    if (!INTERNAL.api) {
      INTERNAL.pendingCalls = INTERNAL.pendingCalls || [];
      INTERNAL.pendingCalls.push(() => { try { if (INTERNAL.api) INTERNAL.api.drawRoute(r); } catch {} });
      return;
    }
    await INTERNAL.api.drawRoute(r);
  },
  clear() {
    if (INTERNAL.api) INTERNAL.api.clear();
    if (INTERNAL.root && INTERNAL.container) {
      try { INTERNAL.root.unmount(); } catch {}
      INTERNAL.root = null;
      INTERNAL.api = null;
      INTERNAL.container = null;
    }
  },
  onClick(cb: (coords: [number, number]) => void) {
    INTERNAL.clickCb = cb;
    if (INTERNAL.api?.onClick) INTERNAL.api.onClick(cb);
  },
  fitBounds(bounds: Array<[number, number]> | { southWest: [number, number]; northEast: [number, number] }, options?: any) {
    // Конвертируем объект bounds в массив, если нужно
    const boundsArray: Array<[number, number]> = Array.isArray(bounds) 
      ? bounds 
      : [bounds.southWest, bounds.northEast];
    
    if (!INTERNAL.api) {
      INTERNAL.pendingCalls = INTERNAL.pendingCalls || [];
      INTERNAL.pendingCalls.push(() => { try { if (INTERNAL.api && INTERNAL.api.fitBounds) INTERNAL.api.fitBounds!(boundsArray, options); } catch {} });
      return;
    }
    INTERNAL.api.fitBounds && INTERNAL.api.fitBounds(boundsArray, options);
  },
  setView(center: [number, number], zoom?: number) {
    if (!INTERNAL.api) {
      INTERNAL.pendingCalls = INTERNAL.pendingCalls || [];
      INTERNAL.pendingCalls.push(() => { try { if (INTERNAL.api && INTERNAL.api.setView) INTERNAL.api.setView!(center, zoom); } catch {} });
      return;
    }
    INTERNAL.api.setView && INTERNAL.api.setView(center, zoom);
  },
  // Backwards-compatible alias
  setCenter(center: [number, number], zoom?: number) {
    if (!INTERNAL.api) {
      INTERNAL.pendingCalls = INTERNAL.pendingCalls || [];
      INTERNAL.pendingCalls.push(() => { try { if (INTERNAL.api && INTERNAL.api.setCenter) INTERNAL.api.setCenter!(center, zoom); else if (INTERNAL.api && INTERNAL.api.setView) INTERNAL.api.setView!(center, zoom); } catch {} });
      return;
    }
    if (INTERNAL.api.setCenter) INTERNAL.api.setCenter(center, zoom);
    else INTERNAL.api.setView && INTERNAL.api.setView(center, zoom);
  },
  // Optional hook used by some components (no-op if adapter doesn't implement)
  setBaseStyle(style: any) {
    if (!INTERNAL.api) {
      INTERNAL.pendingCalls = INTERNAL.pendingCalls || [];
      INTERNAL.pendingCalls.push(() => { try { if (INTERNAL.api && (INTERNAL.api as any).setBaseStyle) (INTERNAL.api as any).setBaseStyle(style); } catch {} });
      return;
    }
    try { if ((INTERNAL.api as any).setBaseStyle) (INTERNAL.api as any).setBaseStyle(style); } catch {}
  },
  onRouteGeometry(cb: (coords: Array<[number, number]>) => void) {
    INTERNAL.routeGeometryCb = cb;
  },
  onRouteStats(cb: (stats: any) => void) {
    INTERNAL.routeStatsCb = cb;
  }
};

export default mapFacade;
