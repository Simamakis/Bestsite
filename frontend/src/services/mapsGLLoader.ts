// Simple loader for MapLibre GL (or any available MapsGL impl)

declare global {
  interface Window {
    maplibregl?: any;
    mapboxgl?: any;
    mapgl?: any;
    __MAPGL_STYLE?: string;
    __loadingMapsGL?: boolean;
    __loadedMapsGL?: boolean;
  }
}

export async function loadMapsGL(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.maplibregl || window.mapboxgl || window.mapgl) {
    if (!window.__MAPGL_STYLE) window.__MAPGL_STYLE = 'https://demotiles.maplibre.org/style.json';
    return;
  }
  if (window.__loadedMapsGL) return;
  if (window.__loadingMapsGL) {
    await new Promise<void>((resolve) => {
      const check = () => {
        if (window.maplibregl || window.mapboxgl || window.mapgl) resolve();
        else setTimeout(check, 50);
      };
      check();
    });
    if (!window.__MAPGL_STYLE) window.__MAPGL_STYLE = 'https://demotiles.maplibre.org/style.json';
    return;
  }
  window.__loadingMapsGL = true;
  // Inject CSS
  try {
    if (!document.querySelector('link[data-maplibre-css]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css';
      link.setAttribute('data-maplibre-css', '1');
      document.head.appendChild(link);
    }
  } catch {}
  // Inject JS
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js';
    script.async = true;
    script.onload = () => {
      window.__loadedMapsGL = true;
      if (!window.__MAPGL_STYLE) window.__MAPGL_STYLE = 'https://demotiles.maplibre.org/style.json';
      resolve();
    };
    script.onerror = () => reject(new Error('Failed to load MapLibre GL script'));
    document.head.appendChild(script);
  });
}


