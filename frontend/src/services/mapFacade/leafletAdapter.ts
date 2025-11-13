import type { MapConfig, MapMarker, Route } from './index';

type FacadeApi = {
  addMarker: (m: MapMarker) => void;
  removeMarker: (id: string) => void;
  drawRoute: (r: Route) => Promise<void>;
  clear: () => void;
  onClick: (cb: (coords: [number, number]) => void) => void;
  fitBounds?: (bounds: Array<[number, number]>, options?: any) => void;
  setView?: (center: [number, number], zoom?: number) => void;
};

export async function initializeLeaflet(container: HTMLElement, config: MapConfig): Promise<FacadeApi> {
  // Загружаем leaflet динамически чтобы не тянуть библиотеку в бандл, если не используется
  const L = (await import('leaflet')) as any;
  // markercluster может не экспортировать esm отображаемо — просто импортируем модуль чтобы подключить его
  try { await import('leaflet.markercluster'); } catch {}

  // Создаём карту
  const center = config.center || [55.76, 37.64];
  const zoom = config.zoom || 10;
  const map = L.map(container, { center, zoom, zoomControl: true, preferCanvas: true });

  const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const tileLayer = L.tileLayer(tileUrl, { attribution: '© OpenStreetMap contributors' }).addTo(map);

  // Создаём группу кластеров, если плагин подключён. Избегаем optional chaining в `new`.
  let markerClusterGroup: any;
  try {
    if ((L as any).markerClusterGroup) {
      markerClusterGroup = (L as any).markerClusterGroup();
    } else if ((L as any).MarkerClusterGroup) {
      markerClusterGroup = new (L as any).MarkerClusterGroup();
    } else {
      markerClusterGroup = L.layerGroup();
    }
  } catch (err) {
    markerClusterGroup = L.layerGroup();
  }

  const markerMap: Record<string, any> = {};
  let routeLayer: any = null;
  let clickCb: ((coords: [number, number]) => void) | null = null;

  map.on('click', (e: any) => {
    const lat = e.latlng.lat;
    const lon = e.latlng.lng;
    if (clickCb) clickCb([lat, lon]);
  });

  if (markerClusterGroup && markerClusterGroup.addTo) markerClusterGroup.addTo(map);

  // Добавляем начальные маркеры
  if (Array.isArray(config.markers)) {
    config.markers.forEach(m => {
      const mk = L.marker([m.lat, m.lon]);
      (mk as any).__id = m.id;
      markerMap[m.id] = mk;
      markerClusterGroup.addLayer(mk);
    });
  }

  async function addMarker(m: MapMarker) {
    const mk = L.marker([m.lat, m.lon]);
    (mk as any).__id = m.id;
    markerMap[m.id] = mk;
    // If popup DOM node provided, bind it. Leaflet accepts HTMLElement as popup content.
    try {
      if ((m as any).popupContainer && (m as any).popupContainer instanceof HTMLElement) {
        mk.bindPopup((m as any).popupContainer, { maxWidth: 300, className: 'custom-popup' });
      } else if ((m as any).popupHtml && typeof (m as any).popupHtml === 'string') {
        mk.bindPopup((m as any).popupHtml, { maxWidth: 300, className: 'custom-popup' });
      }
    } catch (e) {
      // ignore popup binding failure
    }

    if (markerClusterGroup && markerClusterGroup.addLayer) markerClusterGroup.addLayer(mk);
    else mk.addTo(map);
  }

  function removeMarker(id: string) {
    const mk = markerMap[id];
    if (!mk) return;
    try {
      if (markerClusterGroup && markerClusterGroup.removeLayer) markerClusterGroup.removeLayer(mk);
      else map.removeLayer(mk);
    } catch {}
    delete markerMap[id];
  }

  async function drawRoute(r: Route) {
    try {
      // Удаляем старую
      if (routeLayer) {
        try { map.removeLayer(routeLayer); } catch {}
        routeLayer = null;
      }
      if (!r || !Array.isArray(r.points) || r.points.length < 2) return;
      const latlngs = r.points.map(p => [p[0], p[1]]);
      routeLayer = L.polyline(latlngs, { color: r.color || '#3B82F6', weight: 4 }).addTo(map);
      map.fitBounds(routeLayer.getBounds(), { padding: [40, 40] });
    } catch (e) {
      // ignore
    }
  }

  function fitBounds(bounds: Array<[number, number]>, options?: any) {
    try {
      if (!bounds || bounds.length === 0) return;
      const latlngs = bounds.map(p => [p[0], p[1]]);
      if (routeLayer) {
        try { map.removeLayer(routeLayer); } catch {}
        routeLayer = null;
      }
      routeLayer = L.polyline(latlngs, { color: '#3B82F6', weight: 3 }).addTo(map);
      try { map.fitBounds(routeLayer.getBounds(), options || { padding: [40, 40] }); } catch {}
    } catch (e) {}
  }

  function setView(center: [number, number], zoom?: number) {
    try { map.setView(center, zoom ?? map.getZoom()); } catch (e) {}
  }

  function clear() {
    try {
      Object.values(markerMap).forEach((mk: any) => {
        try { if (markerClusterGroup && markerClusterGroup.removeLayer) markerClusterGroup.removeLayer(mk); else map.removeLayer(mk); } catch {}
      });
      for (const k in markerMap) delete markerMap[k];
      if (routeLayer) { try { map.removeLayer(routeLayer); } catch {} routeLayer = null; }
      try { map.remove(); } catch {}
    } catch {}
  }

  function onClick(cb: (coords: [number, number]) => void) { clickCb = cb; }

  return {
    addMarker,
    removeMarker,
    drawRoute,
    clear,
    onClick
    ,fitBounds, setView
  } as FacadeApi;
}

export default { initializeLeaflet };
