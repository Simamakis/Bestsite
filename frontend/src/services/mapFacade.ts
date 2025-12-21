// Cartographic Facade: single entry for maps with provider adapters
import { getCategoryByKey, getCategoryColor, getMarkerIconPath, getFontAwesomeIconName } from '../constants/markerCategories';
import { CATEGORIES } from '../constants/categories';

export type MapProvider = 'yandex' | 'leaflet' | 'mapsgl';

export interface Bounds {
  southWest: [number, number]; // [lat, lng]
  northEast: [number, number]; // [lat, lng]
}

export interface MapMarker {
  id?: string;
  lat: number; // latitude
  lon: number; // longitude
  title?: string;
  description?: string;
  category?: string; // Категория маркера (nature, restaurant, hotel, etc.)
  type?: 'blog' | 'post' | 'event' | 'route' | 'other';
  iconUrl?: string;
  iconSize?: [number, number]; // [width, height] px
  iconAnchor?: [number, number]; // [x,y] px from top-left
  routeMarker?: 'start' | 'end'; // Специальный маркер для начала/конца маршрута с буквой A/B
}

export interface Route {
  id?: string;
  points: Array<[number, number]>; // [lat, lng]
  color?: string;
}

export interface RouteStats {
  distanceText: string;
  durationText: string;
  distanceMeters: number;
  durationSeconds: number;
}

export interface MapConfig {
  provider: MapProvider;
  center: [number, number]; // [lat, lng]
  zoom: number;
  markers?: MapMarker[];
  routes?: Route[];
  // Базовый стиль для GL-карт: 'opentopo' (растровый OpenTopoMap) или 'alidade' (вектор Stadia)
  glBase?: 'opentopo' | 'alidade' | 'osm';
  stadiaKey?: string; // API-ключ Stadia Maps для Alidade
}

export interface UnifiedMapMethods {
  initialize(container: HTMLElement, config: MapConfig): Promise<any>;
  setCenter(coord: [number, number]): void; // [lat, lng]
  addMarker(marker: MapMarker): void;
  removeMarker(id: string): void;
  drawRoute(route: Route): void;
  getBounds(): Bounds | null;
  getCenter(): [number, number] | null;
  clear(): void;
  onClick(handler: (latLng: [number, number]) => void): void;
  onRouteStats?(handler: (stats: RouteStats) => void): void;
  onRouteGeometry?(handler: (coords: Array<[number, number]>) => void): void;
  fitBounds?(bounds: Bounds, padding?: number): void;
  limitBounds?(bounds: Bounds): void;
  setBaseStyle?(style: 'opentopo' | 'alidade' | 'osm'): void;
}

// Utilities
import { API_KEYS } from '../config/api';
// Яндекс API использует порядок [lat, lon]
const toYandex = (coord: [number, number]): [number, number] => [coord[0], coord[1]]; // [lat, lon]
const fromYandex = (coord: [number, number]): [number, number] => [coord[0], coord[1]]; // [lat, lon]
// Убрали жёсткую фиксацию Москвы, используем центр из конфигурации

// Yandex Maps adapter
class YandexAdapter implements UnifiedMapMethods {
  private map: any | null = null;
  private geoObjects: any[] = [];
  private markerById: Map<string, any> = new Map();
  private clickHandler: ((coords: [number, number]) => void) | null = null;
  private routeStatsHandler: ((stats: RouteStats) => void) | null = null;
  private routeGeometryHandler: ((coords: Array<[number, number]>) => void) | null = null;

  async initialize(container: HTMLElement, config: MapConfig): Promise<any> {
    // Ensure ymaps is available and ready (lazy load script if missing)
    await new Promise<void>((resolve, reject) => {
      const win: any = window as any;
      const ensureReady = () => {
        try {
          win.ymaps.ready(() => resolve());
        } catch (e) {
          reject(e);
        }
      };

      if (win.ymaps && win.ymaps.ready) {
        ensureReady();
        return;
      }

      // Load script once
      if (!win.__ymapsLoading) {
        win.__ymapsLoading = true;
        const script = document.createElement('script');
        const apiKey = API_KEYS?.YANDEX_MAPS || '';
        script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
        script.async = true;
        script.onload = () => {
          setTimeout(() => {
            if (win.ymaps && win.ymaps.ready) {
              ensureReady();
            } else {
              reject(new Error('Yandex Maps API loaded but ymaps is unavailable'));
            }
          }, 0);
        };
        script.onerror = () => reject(new Error('Failed to load Yandex Maps API script'));
        document.head.appendChild(script);
      } else {
        // Another caller is loading, poll for availability
        const interval = setInterval(() => {
          if (win.ymaps && win.ymaps.ready) {
            clearInterval(interval);
            ensureReady();
          }
        }, 50);
        setTimeout(() => {
          clearInterval(interval);
          if (!(win.ymaps && win.ymaps.ready)) {
            reject(new Error('Timed out waiting for Yandex Maps API'));
          }
        }, 10000);
      }
    });

    const ymaps: any = (window as any).ymaps;
    // Используем центр, переданный в конфигурации
    const [lat, lng] = config.center;
    const yandexCenter: [number, number] = [lat, lng];
    
    console.log('🔧 Инициализация карты Яндекс:', { 
      appCoords: [lat, lng], 
      yandexCoords: yandexCenter,
      container: container.offsetWidth, 
      zoom: config.zoom 
    });
    
    // Яндекс ожидает [lat, lon]
    this.map = new ymaps.Map(container, {
      center: yandexCenter, // Прямо [lng, lat] для Яндекса
      zoom: config.zoom,
      controls: ['zoomControl']
    });
    
    console.log('🔧 Карта создана:', this.map);
    
    // Проверяем фактические координаты центра после создания
    setTimeout(() => {
      const actualCenter = this.map.getCenter();
      console.log('✅ Карта инициализирована, фактический центр:', actualCenter);
    }, 100);

    // Устанавливаем центр из конфигурации
    try { this.map.setCenter(yandexCenter, config.zoom ?? 10); } catch {}

    // Initial markers
    (config.markers || []).forEach(m => this.addMarker(m));
    // Initial routes
    (config.routes || []).forEach(r => this.drawRoute(r));
    
    console.log('🔧 Карта инициализирована с', config.markers?.length, 'метками и', config.routes?.length, 'маршрутами');

    return this.map;
  }

  setCenter(coord: [number, number], zoom?: number): void {
    if (!this.map) {
      console.warn('⚠️ Попытка установить центр до инициализации карты');
      return;
    }
    // Яндекс ожидает [lat, lon]
    const [lat, lng] = coord;
    const yandexCoords: [number, number] = [lat, lng];
    console.log('🔧 Устанавливаем центр карты:', { app: [lat, lng], yandex: yandexCoords, zoom });
    // Устанавливаем центр и зум (если указан)
    const targetZoom = zoom !== undefined ? zoom : 10;
    try {
      this.map.setCenter(yandexCoords, targetZoom);
    } catch {
      this.map.setCenter(yandexCoords);
      if (zoom !== undefined) {
        try { this.map.setZoom?.(targetZoom); } catch {}
      }
    }
    // Проверяем реальный центр после установки
    setTimeout(() => {
      const actualCenter = this.map.getCenter();
      console.log('✅ Центр карты установлен, фактический:', actualCenter);
    }, 100);
  }

  addMarker(marker: MapMarker): void {
    if (!this.map) {
      console.error('❌ Карта не инициализирована для добавления метки');
      return;
    }
    const ymaps: any = (window as any).ymaps;
    // Яндекс ожидает [lat, lon]
    const [lat, lon] = [marker.lat, marker.lon];
    const yandexCoords: [number, number] = [lat, lon];
    
    console.log('🔧 Добавляем метку:', { 
      id: marker.id, 
      title: marker.title, 
      appCoords: [lat, lon],
      yandexCoords 
    });
    
    const placemark = new ymaps.Placemark(
      yandexCoords,
      {
        balloonContent: marker.title || '',
        hintContent: marker.title || ''
      },
      {
        preset: 'islands#blueDotIcon',
        balloonCloseButton: false,
        zIndex: 10000
      }
    );
    this.map.geoObjects.add(placemark);
    this.geoObjects.push(placemark);
    if (marker.id) {
      try { this.markerById.set(marker.id, placemark); } catch {}
    }
    
    // Проверяем фактические координаты метки после добавления
    const actualCoords = placemark.geometry.getCoordinates();
    console.log('✅ Метка добавлена на карту, фактические координаты:', actualCoords);
  }

  removeMarker(id: string): void {
    if (!this.map) return;
    try {
      const pm = this.markerById.get(id);
      if (pm) {
        this.map.geoObjects.remove(pm);
        this.markerById.delete(id);
        // Также уберем из общего списка для clear()
        this.geoObjects = this.geoObjects.filter(o => o !== pm);
      }
    } catch {}
  }

  drawRoute(route: Route): void {
    if (!this.map) {
      console.error('❌ Карта не инициализирована для добавления маршрута');
      return;
    }
    if (!route || !Array.isArray(route.points) || route.points.length < 2) {
      console.error('❌ Неверные данные маршрута');
      return;
    }
    
    console.log('🔧 Добавляем маршрут:', { id: route.id, points: route.points.length });
    
    const ymaps: any = (window as any).ymaps;
    // Строим маршрут по дорогам через MultiRoute
    const referencePoints = (route.points || []).map(p => [p[0], p[1]]);
    const multiRoute = new ymaps.multiRouter.MultiRoute({ referencePoints }, {
      routingMode: 'auto',
      boundsAutoApply: false,
      wayPointDraggable: false,
      viaPointDraggable: false
    });
    try { multiRoute.options.set('zIndex', 1); } catch {}
    multiRoute.model.events.add('requestsuccess', () => {
      try {
        const active = multiRoute.getActiveRoute();
        const distance = active?.properties.get('distance');
        const duration = active?.properties.get('duration');
        const stats: RouteStats = {
          distanceText: distance?.text ?? '',
          durationText: duration?.text ?? '',
          distanceMeters: distance?.value ?? 0,
          durationSeconds: duration?.value ?? 0
        };
        console.log('📏 Статистика маршрута:', stats);
        this.routeStatsHandler?.(stats);

        // Передаём детальную геометрию активного маршрута (все точки линии)
        try {
          const path = active?.getPaths?.()?.get(0);
          if (!path) {
            console.warn('⚠️ Не удалось получить path из активного маршрута');
            return;
          }
          
          const segments = path?.getSegments?.() || [];
          const allCoords: Array<[number, number]> = [];
          
          console.log('🔧 Извлекаем геометрию маршрута, сегментов:', segments.length);
          
          segments.forEach((seg: any, segIdx: number) => {
            try {
              const coords: number[][] = seg?.geometry?.getCoordinates?.() || [];
              console.log(`  Сегмент ${segIdx}: ${coords.length} точек`);
              
              // Yandex Maps возвращает координаты в формате [lon, lat], конвертируем в [lat, lon]
              coords.forEach((c: number[]) => {
                if (Array.isArray(c) && c.length >= 2) {
                  const lon = c[0];
                  const lat = c[1];
                  // Проверяем валидность координат (Yandex использует [lon, lat])
                  if (Number.isFinite(lon) && Number.isFinite(lat) && 
                      lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90) {
                    // Конвертируем из [lon, lat] в [lat, lon] для нашего формата
                    allCoords.push([lat, lon]);
                  }
                }
              });
            } catch (err) {
              console.warn(`⚠️ Ошибка извлечения координат сегмента ${segIdx}:`, err);
            }
          });
          
          console.log(`✅ Извлечено ${allCoords.length} точек геометрии маршрута`);
          
          if (allCoords.length > 1) {
            this.routeGeometryHandler?.(allCoords);
            console.log('✅ Геометрия маршрута передана через routeGeometryHandler');
          } else {
            console.warn('⚠️ Недостаточно точек геометрии для маршрута:', allCoords.length);
          }
        } catch (err) {
          console.error('❌ Ошибка извлечения геометрии маршрута:', err);
        }
      } catch {}
      console.log('✅ Маршрут построен по дорогам (MultiRoute)');
    });
    multiRoute.model.events.add('requestfail', (e: any) => {
      console.warn('⚠️ Ошибка построения маршрута (MultiRoute), упадём на прямую линию', e);
      try {
        const fallback = new ymaps.Polyline(referencePoints, {}, {
          strokeColor: route.color || '#3B82F6',
          strokeWidth: 4,
          opacity: 0.8,
          zIndex: 1
        });
        this.map.geoObjects.add(fallback);
        this.geoObjects.push(fallback);
      } catch {}
    });
    this.map.geoObjects.add(multiRoute);
    this.geoObjects.push(multiRoute);
  }

  getBounds(): Bounds | null {
    if (!this.map) return null;
    try {
      const b = this.map.getBounds(); // [[latSW, lonSW], [latNE, lonNE]]
      if (!Array.isArray(b) || b.length !== 2) return null;
      const sw = fromYandex([b[0][0], b[0][1]]);
      const ne = fromYandex([b[1][0], b[1][1]]);
      return { southWest: sw, northEast: ne };
    } catch {
      return null;
    }
  }

  getCenter(): [number, number] | null {
    if (!this.map) return null;
    try {
      const c = this.map.getCenter(); // [lat, lon]
      const [lat, lon] = c as [number, number];
      return [lat, lon];
    } catch {
      return null;
    }
  }

  clear(): void {
    if (!this.map) return;
    this.map.geoObjects.removeAll();
    this.geoObjects = [];
    this.markerById.clear();
  }

  onClick(handler: (latLng: [number, number]) => void): void {
    if (!this.map) {
      this.clickHandler = handler;
      return;
    }
    const ymaps: any = (window as any).ymaps;
    // Удаляем предыдущий, если был
    if ((this as any)._clickSubscription) {
      this.map.events.remove('click', (this as any)._clickSubscription);
    }
    const cb = (e: any) => {
      try {
        const coords = e.get('coords'); // Yandex возвращает [lat, lon]
        if (Array.isArray(coords) && coords.length === 2) {
          const [lat, lon] = coords as [number, number];
          console.log('🖱️ Клик по карте Yandex:', { raw: coords });
          handler([lat, lon]);
        }
      } catch (err) {
        console.error('❌ Ошибка обработки клика:', err);
      }
    };
    (this as any)._clickSubscription = cb;
    this.map.events.add('click', cb);
  }

  onRouteStats(handler: (stats: RouteStats) => void): void {
    this.routeStatsHandler = handler;
  }

  onRouteGeometry(handler: (coords: Array<[number, number]>) => void): void {
    this.routeGeometryHandler = handler;
  }

  fitBounds(bounds: Bounds, padding: number = 24): void {
    try {
      const ymaps: any = (window as any).ymaps;
      const sw = [bounds.southWest[0], bounds.southWest[1]];
      const ne = [bounds.northEast[0], bounds.northEast[1]];
      this.map?.setBounds?.([sw, ne], { checkZoomRange: true, duration: 200 });
    } catch {}
  }

  limitBounds(bounds: Bounds): void {
    try {
      const sw = [bounds.southWest[0], bounds.southWest[1]];
      const ne = [bounds.northEast[0], bounds.northEast[1]];
      this.map?.setBounds?.([sw, ne], { checkZoomRange: true, duration: 0 });
    } catch {}
  }
}

// Stubs for future adapters (not wired yet)
class LeafletAdapter implements UnifiedMapMethods {
  private map: any | null = null;

  async initialize(container: HTMLElement, config: MapConfig): Promise<any> {
    const win: any = window as any;
    const L = win.L;
    if (!L) throw new Error('Leaflet is not loaded');

    this.map = L.map(container).setView(config.center, config.zoom);
    try {
      // Try to add a default tile layer if available in project
      L.tileLayer?.('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      }).addTo(this.map);
    } catch {}

    (config.markers || []).forEach(m => this.addMarker(m));
    (config.routes || []).forEach(r => this.drawRoute(r));
    return this.map;
  }

  setCenter(coord: [number, number]): void {
    if (!this.map) return;
    this.map.setView(coord, this.map.getZoom());
  }

  addMarker(marker: MapMarker): void {
    if (!this.map) return;
    const win: any = window as any;
    const L = win.L;
    if (!L) return;
    const m = L.marker([marker.lat, marker.lon]).addTo(this.map);
    if (marker.title) m.bindPopup(marker.title);
  }

  removeMarker(id: string): void {
    // Leaflet stub: no-op for now (markers not keyed)
  }

  drawRoute(route: Route): void {
    if (!this.map || !route || !Array.isArray(route.points) || route.points.length < 2) return;
    const win: any = window as any;
    const L = win.L;
    if (!L) return;
    const polyline = L.polyline(route.points, { color: route.color || '#3B82F6', weight: 4, opacity: 0.8 });
    polyline.addTo(this.map);
  }

  getBounds(): Bounds | null {
    if (!this.map) return null;
    try {
      const b = this.map.getBounds();
      return {
        southWest: [b.getSouth(), b.getWest()],
        northEast: [b.getNorth(), b.getEast()]
      };
    } catch {
      return null;
    }
  }

  getCenter(): [number, number] | null {
    if (!this.map) return null;
    try {
      const c = this.map.getCenter();
      return [c.lat, c.lng];
    } catch {
      return null;
    }
  }

  clear(): void {
    if (!this.map) return;
    this.map.eachLayer((layer: any) => {
      if (layer !== this.map) {
        this.map.removeLayer(layer);
      }
    });
  }

  onClick(handler: (latLng: [number, number]) => void): void {
    if (!this.map) return;
    const win: any = window as any;
    const L = win.L;
    if (!L) return;
    this.map.off('click');
    this.map.on('click', (e: any) => {
      try {
        handler([e.latlng.lat, e.latlng.lng]);
      } catch {}
    });
  }

  fitBounds(bounds: Bounds, padding: number = 24): void {
    if (!this.map) return;
    try {
      const sw = bounds.southWest;
      const ne = bounds.northEast;
      this.map.fitBounds([sw, ne], { padding });
    } catch {}
  }

  limitBounds(bounds: Bounds): void {
    if (!this.map) return;
    try {
      this.map.setMaxBounds([bounds.southWest, bounds.northEast]);
    } catch {}
  }
}

class MapsGLAdapterStub implements UnifiedMapMethods {
  private map: any | null = null;
  private markers: Map<string, any> = new Map();
  private overlays: any[] = [];
  private clickUnsub: any | null = null;
  private baseStyle: 'opentopo' | 'alidade' | 'osm' = 'opentopo';
  private markerData: MapMarker[] = [];
  private routeData: Route[] = [];
  private attributionAdded: boolean = false;

  // For MapsGL-like libs (maplibre-gl/Mapbox GL style), coordinates are [lon, lat]
  private toGL(coord: [number, number]): [number, number] { return [coord[1], coord[0]]; }
  private fromGL(coord: [number, number]): [number, number] { return [coord[1], coord[0]]; }

  async initialize(container: HTMLElement, config: MapConfig): Promise<any> {
    const win: any = window as any;
    const MapGL = win.mapgl || win.mapboxgl || win.maplibregl; // try popular GL providers
    if (!MapGL) throw new Error('MapsGL library is not loaded');

    // Maplibre/Mapbox-style init fallback
    try {
      if (MapGL.Map) {
        // mapboxgl/maplibregl
        const centerGL = this.toGL(config.center);
        this.baseStyle = config.glBase || 'opentopo';
        const stadiaKey = config.stadiaKey || (API_KEYS as any)?.STADIA_MAPS || (API_KEYS as any)?.STADIA;
        // Для 'alidade' используем готовый векторный стиль; иначе пустой и подмешиваем OpenTopoMap
        this.map = new MapGL.Map({
          container,
          style: this.baseStyle === 'alidade'
            ? `https://tiles.stadiamaps.com/styles/alidade_smooth.json${stadiaKey ? `?api_key=${encodeURIComponent(stadiaKey)}` : ''}`
            : { version: 8, sources: {}, layers: [] },
          center: centerGL,
          zoom: config.zoom,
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
        // click
        this.map.on?.('click', (e: any) => {
          try {
            const p = e?.lngLat || e;
            if (!p) return;
            const latLng: [number, number] = [p.lat, p.lng];
            (this as any)._clickHandler?.(latLng);
          } catch {}
        });
        // add initial once loaded
        const onLoad = () => {
          try {
            if (this.baseStyle === 'opentopo') {
              if (!this.map.getSource('opentopomap')) {
                this.map.addSource('opentopomap', {
                  type: 'raster',
                  tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
                  tileSize: 256
                });
                this.map.addLayer({ id: 'opentopomap-raster', type: 'raster', source: 'opentopomap', minzoom: 0, maxzoom: 19 });
              }
            } else if (this.baseStyle === 'osm') {
              if (!this.map.getSource('osmtiles')) {
                this.map.addSource('osmtiles', {
                  type: 'raster',
                  tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
                  tileSize: 256
                });
                this.map.addLayer({ id: 'osmtiles-raster', type: 'raster', source: 'osmtiles', minzoom: 0, maxzoom: 19 });
              }
            }
            // Единый компактный атрибут контрол (добавляем один раз)
            if (!this.attributionAdded) {
              const text = this.baseStyle === 'alidade'
                ? '© Stadia Maps, © OpenMapTiles, © OpenStreetMap contributors'
                : (this.baseStyle === 'opentopo'
                  ? '© OpenTopoMap, © OpenStreetMap contributors'
                  : '© OpenStreetMap contributors');
              try { this.map.addControl?.(new MapGL.AttributionControl({ compact: true, customAttribution: text })); } catch {}
              this.attributionAdded = true;
            }
          } catch {}
          // Сохраним входные данные для возможного пересоздания поверх смены стиля
          this.markerData = [...(config.markers || [])];
          this.routeData = [...(config.routes || [])];
          this.markerData.forEach(m => this.addMarker(m));
          this.routeData.forEach(r => this.drawRoute(r));
        };
        if (this.map.loaded?.()) onLoad(); else this.map.on?.('load', onLoad);
        return this.map;
      }
    } catch {}

    // Generic/fallback minimal API
    // Expect win.mapgl with constructor signature new mapgl.Map({container, center:[lon,lat], zoom})
    const centerGL = this.toGL(config.center);
    this.map = new MapGL.Map({ container, center: centerGL, zoom: config.zoom });
    this.map.on?.('click', (e: any) => {
      try {
        const p = e?.lngLat || e;
        if (!p) return;
        const latLng: [number, number] = [p.lat, p.lng];
        (this as any)._clickHandler?.(latLng);
      } catch {}
    });
    this.markerData = [...(config.markers || [])];
    this.routeData = [...(config.routes || [])];
    this.markerData.forEach(m => this.addMarker(m));
    this.routeData.forEach(r => this.drawRoute(r));
    return this.map;
  }

  setCenter(coord: [number, number]): void {
    if (!this.map) return;
    const gl = this.toGL(coord);
    try { this.map.setCenter?.(gl); } catch {}
    try { this.map.jumpTo?.({ center: gl }); } catch {}
  }

  addMarker(marker: MapMarker): void {
    if (!this.map) return;
    const win: any = window as any;
    const MapGL = win.mapboxgl || win.maplibregl || win.mapgl;
    const positionGL = this.toGL([marker.lat, marker.lon]);
    // Создаём красивый HTML маркер с категорией (каплевидная форма с градиентом)
    const createElement = (m: MapMarker): HTMLElement => {
      // Для маркеров маршрута используем специальный цвет и букву
      let categoryColor: string;
      let displayContent: string;
      
      if (m.routeMarker === 'start') {
        // Маркер начала маршрута - зелёный с буквой A
        categoryColor = '#10B981'; // Зелёный цвет маршрута
        displayContent = 'A';
      } else if (m.routeMarker === 'end') {
        // Маркер конца маршрута - зелёный с буквой B
        categoryColor = '#10B981'; // Зелёный цвет маршрута
        displayContent = 'B';
      } else {
        // Обычный маркер с категорией
        categoryColor = getCategoryColor(m.category || 'other');
        const faIconName = getFontAwesomeIconName(m.category || 'other');
        displayContent = `<i class="fas ${faIconName}"></i>`;
      }
      
      const [w, h] = m.iconSize || [34, 44];
      
      // Создаём каплевидный SVG маркер ТОЧНО как в примере пользователя
      const el = document.createElement('div');
      el.title = m.title || '';
      // Чуть сдвигаем вниз, чтобы остриё капли точно упиралось в координату (для маршрутных меток сильнее)
      // Не применяем собственный translate: позиционирование делает сам MapGL.Marker (anchor/offset)
      el.style.transform = '';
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
        } : { r: 255, g: 170, b: 170 }; // Розовый по умолчанию
      };
      const rgb = hexToRgb(categoryColor);
      // Верхняя часть градиента - насыщенный цвет категории
      const topColor = categoryColor;
      // Нижняя часть градиента - светлый оттенок того же цвета
      const bottomColor = `rgb(${Math.min(255, rgb.r + 100)}, ${Math.min(255, rgb.g + 100)}, ${Math.min(255, rgb.b + 100)})`;
      
      // Уникальный ID для градиента и фильтра
      const markerId = (m.id || Math.random().toString(36).substr(2, 9)).replace(/[^a-z0-9]/gi, '');
      const gradientId = `grad-${markerId}`;
      const filterId = `shadow-${markerId}`;
      
      // Создаём SVG каплевидный маркер ТОЧНО как в примере
      el.innerHTML = `
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
        <svg width="${w}" height="${h}" viewBox="-3 -3 50 74" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <!-- Градиент: сверху насыщенный цвет категории → снизу светло-розовый/светлый оттенок -->
            <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="50%" stop-color="${topColor}"/>
              <stop offset="100%" stop-color="${bottomColor}"/>
            </linearGradient>
            
            <!-- Тень -->
            <filter id="${filterId}" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000000" flood-opacity="0.3"/>
            </filter>
          </defs>
          
          <g filter="url(#${filterId})">
            <!-- 🔥 Капля: плавный переход от круга к бокам (ТОЧНАЯ ФОРМА) -->
            <path d="M22 0 
                     C14 0, 0 8, 0 26 
                     C0 42, 14 56, 22 68 
                     C30 56, 44 42, 44 26 
                     C44 8, 30 0, 22 0 Z"
                  fill="url(#${gradientId})"
                  stroke="#000000"
                  stroke-width="2"/>
            
            <!-- Прозрачный круг — поднят выше, чтобы отступ сверху = отступу сбоку -->
            <circle cx="22" cy="22" r="14" fill="white"/>
            
            <!-- Буква A/B для маршрута или иконка категории — идеально по центру круга -->
            <foreignObject x="8" y="8" width="28" height="28">
              <div xmlns="http://www.w3.org/1999/xhtml" style="
                width: 100%;
                height: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: ${m.routeMarker ? categoryColor : '#000000'};
                font-size: ${m.routeMarker ? '18px' : '16px'};
                font-weight: ${m.routeMarker ? 'bold' : 'normal'};
                font-family: Arial, sans-serif;
              ">
                ${displayContent}
              </div>
            </foreignObject>
          </g>
        </svg>`;
      
      return el;
    };
    
    // Функция для добавления маркера (может быть вызвана сразу или после загрузки карты)
    const doAddMarker = () => {
      try {
        if (MapGL?.Marker) {
                  const element = createElement(marker);
                  // Увеличиваем z-index маркера, чтобы он был выше любых canvas-слоёв
                  element.style.zIndex = '100000';
                  element.style.position = element.style.position || 'relative';
                  element.style.pointerEvents = element.style.pointerEvents || 'auto';
          
          // Независимые вертикальные смещения для разных типов маршрутных меток
          const MARKER_HEIGHT = 44; // высота иконки капли (iconSize[1])
          // Поднимаем конечный маркер на полную высоту, чтобы остриё совпадало с точкой маршрута
          // Отрицательное значение поднимает вверх, положительное — опускает вниз
          const END_MARKER_Y_OFFSET = -MARKER_HEIGHT;
          const WAYPOINT_Y_OFFSET = -40;   // промежуточные точки — ниже (если понадобятся)

          // Сохраняем исходный offset для анимации
          const baseOffset = marker.routeMarker === 'start'
            ? 0
            : (marker.routeMarker === 'end' ? END_MARKER_Y_OFFSET : WAYPOINT_Y_OFFSET);
          
          const m = new MapGL.Marker({ 
            element,
            anchor: 'bottom', // Якорь снизу, координата = остриё
            offset: [0, baseOffset]
          })
            .setLngLat(positionGL)
            .addTo(this.map);
          
          // Сохраняем ссылку на маркер для управления анимацией
          (element as any).__markerInstance = m;
          (element as any).__baseOffset = baseOffset;
          
          // Добавляем CSS transition для плавной анимации спуска
          element.style.transition = 'transform 0.3s ease-out';
          
          // Добавляем события mouseover/mouseout для мини-попапов (как на map.tsx)
          element.style.cursor = 'pointer';
          
          // Преобразуем MapMarker в MarkerData для MiniMarkerPopup
          const markerData = {
            id: marker.id || '',
            title: marker.title || 'Без названия',
            description: marker.description,
            category: marker.category,
            type: marker.type,
            latitude: marker.lat,
            longitude: marker.lon,
            rating: 0,
            rating_count: 0
          };
          
          // Функция для получения позиции маркера на экране
          const getMarkerScreenPosition = (): { x: number; y: number } | null => {
            if (!this.map) return null;
            try {
              const point = this.map.project(positionGL); // MapsGL использует [lon, lat]
              return { x: point.x, y: point.y };
            } catch {
              return null;
            }
          };
          
          // Mouseover: показываем мини-попап
          element.addEventListener('mouseenter', () => {
            const pos = getMarkerScreenPosition();
            if (pos) {
              window.dispatchEvent(new CustomEvent('marker-mouseenter', {
                detail: { marker: markerData, position: pos, markerId: marker.id }
              }));
            }
          });
          
          // Mouseout: скрываем мини-попап
          element.addEventListener('mouseleave', () => {
            window.dispatchEvent(new CustomEvent('marker-mouseleave', {
              detail: { markerId: marker.id }
            }));
          });
          
          // Click: открываем мини-попап БЕЗ анимации спуска метки
          // Метка остаётся неподвижной при любых действиях
          element.addEventListener('click', (e) => {
            e.stopPropagation();
            const pos = getMarkerScreenPosition();
            if (pos) {
              // Метка НЕ двигается - остаётся на месте
              // Просто отправляем событие клика
              window.dispatchEvent(new CustomEvent('marker-click', {
                detail: { 
                  marker: markerData, 
                  position: pos, 
                  markerId: marker.id,
                  element: element // Передаём элемент для позиционирования попапа
                }
              }));
            }
          });
          // Проверяем, не добавлена ли уже метка с таким ID
          if (marker.id && this.markers.has(marker.id)) {
            // Если метка уже существует, удаляем старую перед добавлением новой
            const existingMarker = this.markers.get(marker.id);
            if (existingMarker) {
              try {
                if (typeof existingMarker.remove === 'function') {
                  existingMarker.remove();
                } else if (typeof existingMarker.removeFrom === 'function') {
                  existingMarker.removeFrom(this.map);
                }
              } catch (e) {
                // Игнорируем ошибки при удалении
              }
              // Удаляем из overlays
              const overlayIndex = this.overlays.indexOf(existingMarker);
              if (overlayIndex !== -1) {
                this.overlays.splice(overlayIndex, 1);
              }
            }
            this.markers.delete(marker.id);
          }
          
          if (marker.id) this.markers.set(marker.id, m);
          this.overlays.push(m);
          this.markerData.push(marker);
          return true;
        }
      } catch (e) {
        console.warn('Failed to add marker via MapGL.Marker:', e);
      }
      // Fallback: minimal add
      try {
        const element = createElement(marker);
        // Проверяем, не добавлена ли уже метка с таким ID
        if (marker.id && this.markers.has(marker.id)) {
          // Если метка уже существует, удаляем старую перед добавлением новой
          const existingMarker = this.markers.get(marker.id);
          if (existingMarker) {
            try {
              if (typeof existingMarker.remove === 'function') {
                existingMarker.remove();
              } else if (typeof existingMarker.removeFrom === 'function') {
                existingMarker.removeFrom(this.map);
              }
            } catch (e) {
              // Игнорируем ошибки при удалении
            }
            // Удаляем из overlays
            const overlayIndex = this.overlays.indexOf(existingMarker);
            if (overlayIndex !== -1) {
              this.overlays.splice(overlayIndex, 1);
            }
          }
          this.markers.delete(marker.id);
        }
        
        const m = (this.map.addMarker?.(positionGL, { element })) || { remove: () => {} };
        if (marker.id) this.markers.set(marker.id, m);
        this.overlays.push(m);
        this.markerData.push(marker);
        return true;
      } catch (e) {
        console.warn('Failed to add marker via fallback:', e);
        return false;
      }
    };
    
    // Если карта уже загружена, добавляем маркер сразу, иначе ждём события 'load'
    if (this.map.loaded?.()) {
      doAddMarker();
    } else {
      this.map.once?.('load', () => {
        doAddMarker();
      });
      // Также пробуем добавить сразу на случай, если loaded() не работает, но карта уже готова
      setTimeout(() => doAddMarker(), 50);
    }
  }

  /**
   * Создаёт HTML для мини-попапа маркера с учётом категории
   * Использует стильные SVG иконки из react-icons/fa через FontAwesome CDN
   */
  private createMarkerPopup(marker: MapMarker): string {
    // Находим категорию из существующего списка с красивыми иконками
    const categoryInfo = marker.category ? CATEGORIES.find(c => c.key === marker.category) : null;
    const categoryColor = categoryInfo?.color || getCategoryColor(marker.category || 'other');
    const categoryLabel = categoryInfo?.label || getCategoryByKey(marker.category || 'other')?.label || 'Место';
    
    // Определяем иконку FontAwesome для попапа
    // Используем централизованную функцию из markerCategories.ts
    const faIcon = getFontAwesomeIconName(marker.category || 'other');
    
    return `
      <div class="marker-popup-container" style="
        backdrop-filter: blur(8px);
        background: rgba(255, 255, 255, 0.95);
        border-radius: 12px;
        padding: 12px 14px;
        min-width: 200px;
        max-width: 280px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        border: 2px solid ${categoryColor}33;
      ">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
        <div style="display: flex; align-items: flex-start; gap: 10px;">
          <div style="
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: linear-gradient(135deg, ${categoryColor}, ${categoryColor}dd);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            box-shadow: 0 2px 8px ${categoryColor}44;
          ">
            <i class="fas ${faIcon}" style="
              font-size: 18px;
              color: white;
              text-shadow: 0 1px 2px rgba(0,0,0,0.2);
            "></i>
          </div>
          <div style="flex: 1; min-width: 0;">
            <div style="
              font-weight: 600;
              font-size: 15px;
              color: #111827;
              margin-bottom: 4px;
              line-height: 1.3;
              word-wrap: break-word;
            ">${marker.title || 'Без названия'}</div>
            <div style="
              display: flex;
              align-items: center;
              gap: 6px;
              margin-bottom: 8px;
            ">
              <span style="
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 3px 10px;
                background: ${categoryColor}15;
                color: ${categoryColor};
                border: 1px solid ${categoryColor}33;
                border-radius: 12px;
                font-size: 11px;
                font-weight: 500;
              ">
                <i class="fas ${faIcon}" style="font-size: 10px;"></i>
                ${categoryLabel}
              </span>
            </div>
            ${marker.description ? `
              <div style="
                font-size: 12px;
                color: #6b7280;
                line-height: 1.4;
                margin-bottom: 10px;
                max-height: 60px;
                overflow: hidden;
                text-overflow: ellipsis;
              ">${marker.description.substring(0, 100)}${marker.description.length > 100 ? '...' : ''}</div>
            ` : ''}
            <button 
              onclick="
                const event = new CustomEvent('marker-details', { 
                  detail: { markerId: '${marker.id || ''}' } 
                });
                window.dispatchEvent(event);
              "
              style="
                width: 100%;
                padding: 6px 12px;
                background: linear-gradient(135deg, ${categoryColor}, ${categoryColor}dd);
                color: white;
                border: none;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s;
                box-shadow: 0 2px 4px ${categoryColor}44;
              "
              onmouseover="this.style.opacity='0.9'; this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 8px ${categoryColor}66'"
              onmouseout="this.style.opacity='1'; this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px ${categoryColor}44'"
            >
              Подробнее
            </button>
          </div>
        </div>
      </div>
    `;
  }

  removeMarker(id: string): void {
    const m = this.markers.get(id);
    try { m?.remove?.(); } catch {}
    this.markers.delete(id);
    this.overlays = this.overlays.filter(o => o !== m);
  }

  drawRoute(route: Route): void {
    if (!this.map || !route) return;
    
    // ПРИОРИТЕТ: используем сохранённую geometry из route_data, если она есть
    // Если нет - используем route.points
    let points: [number, number][] = [];
    const routeData = (route as any).route_data;
    
    if (Array.isArray(routeData?.geometry) && routeData.geometry.length >= 2) {
      // Используем сохранённую geometry напрямую - она уже построена по дорогам
      points = routeData.geometry;
      console.log('📍 MapsGL: Используем сохранённую geometry из route_data, точек:', points.length);
    } else if (Array.isArray(route.points) && route.points.length >= 2) {
      // Fallback на route.points
      points = route.points;
      console.log('📍 MapsGL: Используем route.points, точек:', points.length);
    } else {
      console.warn('⚠️ MapsGL: Нет валидной геометрии маршрута');
      return;
    }
    
    const win: any = window as any;
    const MapGL = win.mapboxgl || win.maplibregl || win.mapgl;
    
    // Конвертируем координаты [lat, lon] → [lon, lat] для MapsGL
    const glCoords = points.map(p => this.toGL(p));
    console.log('📍 MapsGL: Конвертируем координаты [lat,lon] → [lon,lat], точек:', glCoords.length);
    
    try {
      if (this.map.getSource && this.map.addSource && this.map.addLayer) {
        const sourceId = `route-${route.id || Math.random().toString(36).slice(2)}`;
        const layerId = `${sourceId}-line`;
        
        // Удаляем старый слой и источник, если они существуют
        try {
          if (this.map.getLayer(layerId)) this.map.removeLayer(layerId);
          if (this.map.getSource(sourceId)) this.map.removeSource(sourceId);
        } catch {}
        
        if (!this.map.getSource(sourceId)) {
          this.map.addSource(sourceId, {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: { type: 'LineString', coordinates: glCoords },
              properties: {}
            }
          });
          console.log('✅ MapsGL: Источник маршрута создан, координат:', glCoords.length);
          
          // Добавляем слой маршрута с низким приоритетом (ниже маркеров)
          this.map.addLayer({
            id: layerId,
            type: 'line',
            source: sourceId,
            paint: {
              'line-color': route.color || '#3B82F6',
              'line-width': 4,
              'line-opacity': 0.9
            },
            layout: {
              'line-cap': 'round',
              'line-join': 'round'
            }
          });
          
          // Перемещаем слой маршрута ниже всех маркеров (маркеры должны быть выше)
          try {
            // Получаем все слои стиля
            const style = this.map.getStyle();
            const layers = style.layers || [];
            
            // Находим индекс первого маркера (symbol layer) или самого низкого слоя
            let beforeLayerId: string | undefined;
            for (const layer of layers) {
              if (layer.type === 'symbol' || (layer as any).id?.includes('marker')) {
                beforeLayerId = (layer as any).id;
                break;
              }
            }
            
            // Если нашли слой маркера, перемещаем маршрут перед ним
            if (beforeLayerId) {
              this.map.moveLayer(layerId, beforeLayerId);
              console.log('📍 MapsGL: Маршрут перемещён ниже маркеров');
            }
          } catch (e) {
            // Игнорируем ошибки перемещения слоя
            console.warn('⚠️ MapsGL: Не удалось переместить слой маршрута:', e);
          }
        }
        
        this.overlays.push({ remove: () => {
          try { this.map.removeLayer(layerId); } catch {}
          try { this.map.removeSource(sourceId); } catch {}
        }});
        this.routeData.push(route);
        return;
      }
    } catch (e) {
      console.error('❌ MapsGL: Ошибка при добавлении маршрута:', e);
    }
    
    // Fallback: minimal polyline helper if exists
    try { this.map.addPolyline?.(glCoords, { color: route.color || '#3B82F6', width: 4, opacity: 0.9 }); } catch {}
  }

  getBounds(): Bounds | null {
    if (!this.map) return null;
    try {
      const b = this.map.getBounds?.(); // [[w,s],[e,n]] or [w,s,e,n]
      if (!b) return null;
      if (Array.isArray(b) && Array.isArray(b[0])) {
        const sw = this.fromGL([b[0][0], b[0][1]]);
        const ne = this.fromGL([b[1][0], b[1][1]]);
        return { southWest: sw, northEast: ne };
      }
      if (Array.isArray(b) && b.length === 4) {
        const sw = this.fromGL([b[0], b[1]]);
        const ne = this.fromGL([b[2], b[3]]);
        return { southWest: sw, northEast: ne };
      }
    } catch {}
    return null;
  }

  getCenter(): [number, number] | null {
    if (!this.map) return null;
    try {
      const c = this.map.getCenter?.(); // [lon, lat] or {lng,lat}
      if (!c) return null;
      if (Array.isArray(c)) return this.fromGL([c[0], c[1]]);
      if (typeof c.lng === 'number' && typeof c.lat === 'number') return [c.lat, c.lng];
    } catch {}
    return null;
  }

  clear(): void {
    // remove markers and layers we added
    try { 
      // Удаляем все оверлеи (маркеры и маршруты)
      this.overlays.forEach(o => {
        try {
          if (o && typeof o.remove === 'function') {
            o.remove();
          } else if (o && typeof o.removeFrom === 'function') {
            o.removeFrom(this.map);
          }
        } catch (e) {
          // Игнорируем ошибки при удалении отдельных элементов
        }
      });
    } catch (e) {
      // Игнорируем общие ошибки
    }
    this.overlays = [];
    this.markers.clear();
    this.markerData = [];
    this.routeData = [];
  }

  onClick(handler: (latLng: [number, number]) => void): void {
    (this as any)._clickHandler = handler;
  }

  fitBounds(bounds: Bounds, padding: number = 24): void {
    if (!this.map) return;
    try {
      const sw = this.toGL(bounds.southWest);
      const ne = this.toGL(bounds.northEast);
      this.map.fitBounds?.([sw, ne], { padding });
    } catch {}
  }

  limitBounds(bounds: Bounds): void {
    if (!this.map) return;
    try {
      const sw = this.toGL(bounds.southWest);
      const ne = this.toGL(bounds.northEast);
      this.map.setMaxBounds?.([sw, ne]);
    } catch {}
  }

  setBaseStyle(style: 'opentopo' | 'alidade' | 'osm'): void {
    if (!this.map) return;
    const win: any = window as any;
    const MapGL = win.mapboxgl || win.maplibregl || win.mapgl;
    this.baseStyle = style;
    // Сохраним текущие объекты для восстановления после смены стиля
    const markersCopy = [...this.markerData];
    const routesCopy = [...this.routeData];
    // Очистим оверлеи
    this.clear();
    if (this.map.setStyle) {
      const stadiaKey = (API_KEYS as any)?.STADIA_MAPS || (API_KEYS as any)?.STADIA;
    const targetStyle = style === 'alidade'
        ? `https://tiles.stadiamaps.com/styles/alidade_smooth.json${stadiaKey ? `?api_key=${encodeURIComponent(stadiaKey)}` : ''}`
        : { version: 8, sources: {}, layers: [] };
      this.map.setStyle(targetStyle);
      this.map.once?.('styledata', () => {
        try {
        if (style === 'opentopo') {
            if (!this.map.getSource('opentopomap')) {
              this.map.addSource('opentopomap', {
                type: 'raster',
                tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
                tileSize: 256,
                attribution: 'Map data: © OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap (CC-BY-SA)'
              });
              this.map.addLayer({ id: 'opentopomap-raster', type: 'raster', source: 'opentopomap', minzoom: 0, maxzoom: 19 });
            }
        } else if (style === 'osm') {
          if (!this.map.getSource('osmtiles')) {
            this.map.addSource('osmtiles', {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenStreetMap contributors'
            });
            this.map.addLayer({ id: 'osmtiles-raster', type: 'raster', source: 'osmtiles', minzoom: 0, maxzoom: 19 });
          }
        } else {
            try { this.map.addControl?.(new MapGL.AttributionControl({ customAttribution: '© Stadia Maps, © OpenMapTiles, © OpenStreetMap contributors' })); } catch {}
          }
        } catch {}
        // Восстановим пользовательские объекты
        this.markerData = [];
        this.routeData = [];
        markersCopy.forEach(m => this.addMarker(m));
        routesCopy.forEach(r => this.drawRoute(r));
      });
    }
  }
}

class MapFacade {
  private currentProvider: MapProvider = 'yandex';
  private providers: Record<MapProvider, UnifiedMapMethods> = {
    yandex: new YandexAdapter(),
    leaflet: new LeafletAdapter(),
    mapsgl: new MapsGLAdapterStub()
  };

  async initializeMap(container: HTMLElement, config: MapConfig) {
    this.currentProvider = config.provider;
    return this.providers[config.provider].initialize(container, config);
  }

  setCenter(coord: [number, number]) {
    this.providers[this.currentProvider].setCenter(coord);
  }

  addMarker(marker: MapMarker) {
    this.providers[this.currentProvider].addMarker(marker);
  }

  removeMarker(id: string) {
    this.providers[this.currentProvider].removeMarker(id);
  }

  drawRoute(route: Route) {
    this.providers[this.currentProvider].drawRoute(route);
  }

  getBounds(): Bounds | null {
    return this.providers[this.currentProvider].getBounds();
  }

  getCenter(): [number, number] | null {
    return this.providers[this.currentProvider].getCenter();
  }

  clear(): void {
    this.providers[this.currentProvider].clear();
  }

  onClick(handler: (latLng: [number, number]) => void) {
    this.providers[this.currentProvider].onClick(handler);
  }

  onRouteStats(handler: (stats: RouteStats) => void) {
    const provider = this.providers[this.currentProvider];
    if (provider.onRouteStats) provider.onRouteStats(handler);
  }

  onRouteGeometry(handler: (coords: Array<[number, number]>) => void) {
    const provider = this.providers[this.currentProvider];
    if ((provider as any).onRouteGeometry) (provider as any).onRouteGeometry(handler);
  }

  setBaseStyle(style: 'opentopo' | 'alidade' | 'osm') {
    const provider = this.providers[this.currentProvider] as any;
    if (provider.setBaseStyle) provider.setBaseStyle(style as any);
  }

  fitBounds(bounds: Bounds, padding: number = 24) {
    const provider = this.providers[this.currentProvider] as any;
    if (provider.fitBounds) provider.fitBounds(bounds, padding);
  }

  limitBounds(bounds: Bounds) {
    const provider = this.providers[this.currentProvider] as any;
    if (provider.limitBounds) provider.limitBounds(bounds);
  }

  async getCurrentView() {
    return {
      bounds: this.getBounds(),
      center: this.getCenter(),
      provider: this.currentProvider
    };
  }

  async switchProvider(newProvider: MapProvider, container: HTMLElement) {
    if (newProvider === this.currentProvider) return;
    // Basic preservation: try to reuse current center/zoom if available later
    this.currentProvider = newProvider;
    // Re-init with minimal safe defaults; integration layer can pass full state later
    return this.providers[newProvider].initialize(container, {
      provider: newProvider,
      center: this.getCenter() || [55.751244, 37.618423],
      zoom: 10
    });
  }

  // Методы для обратной совместимости
  getMap(): any {
    const provider = this.providers[this.currentProvider] as any;
    return provider?.map || null;
  }

  setView(center: [number, number], zoom: number): void {
    const provider = this.providers[this.currentProvider] as any;
    if (provider?.setView) {
      provider.setView(center, zoom);
    } else if (provider?.map) {
      // Fallback для провайдеров без setView
      this.setCenter(center);
      if (provider.map.setZoom) {
        provider.map.setZoom(zoom);
      }
    }
  }

  // INTERNAL для обратной совместимости
  get INTERNAL() {
    const provider = this.providers[this.currentProvider] as any;
    const map = provider?.map || null;
    const internalState = {
      get api() {
        return map ? { mapInstance: map, map } : null;
      },
      get container() {
        return map?.container || null;
      },
      get routeLayerGroup() {
        return null; // Управляется через адаптеры
      },
      get markerLayerGroup() {
        return null; // Управляется через адаптеры
      },
      externalMarkers: (this as any)._externalMarkers || [],
      routeStatsHandlers: (this as any)._routeStatsHandlers || [],
      pendingClickHandler: (this as any)._pendingClickHandler || null,
      _clickSubscription: (this as any)._clickSubscription || null,
      get _initialized() {
        return !!map;
      },
      set _initialized(value: boolean) {
        // Игнорируем установку
      }
    };
    return internalState;
  }
}

export const mapFacade = new MapFacade();


