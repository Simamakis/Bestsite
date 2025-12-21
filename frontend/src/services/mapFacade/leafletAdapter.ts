// Малый shim-файл: экспортируем имена, которые ожидает фасад.
// При необходимости здесь можно разместить реальную адаптацию Leaflet.

import type { Map as LeafletMap } from 'leaflet';

export type MapMarker = any;
export type Route = any;

// Заглушка для ленивой Yandex-обёртки (если используется)
export const LazyYandexMap: any = undefined;

// Инициализация Leaflet (shim) — при реальной реализации замените на настоящую
export async function initializeLeaflet(container: HTMLElement, config?: any): Promise<{ map?: LeafletMap | null } | null> {
  // Если на странице есть глобальный L — пробуем инициализировать минимально
  const L = (window as any).L;
  if (!L || !container) {
    return null;
  }
  try {
    const map = L.map(container, {
      center: (config && config.center) ? config.center : [55.75, 37.61],
      zoom: (config && typeof config.zoom === 'number') ? config.zoom : 6
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
    return { map };
  } catch {
    return null;
  }
}

// Экспорт дефолтного shim-адаптера
const leafletAdapterShim = {
  initializeLeaflet,
  LazyYandexMap
};

export default leafletAdapterShim;
