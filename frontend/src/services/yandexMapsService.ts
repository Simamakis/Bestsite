interface Place {
  name: string;
  coordinates: [number, number];
}

class YandexMapsService {
  private apiKey: string | null = null;
  private isInitialized: boolean = false;
  private initPromise: Promise<void> | null = null;
  private scriptLoaded: boolean = false;

  constructor() {
    const key = import.meta.env.VITE_YANDEX_MAPS_API_KEY;
    if (!key) {
      this.apiKey = null;
    } else {
      this.apiKey = key;
      }
  }

  private loadScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.ymaps) {
        resolve();
        return;
      }

      if (this.scriptLoaded) {
        // Если скрипт уже загружается, ждем его загрузки
        const checkInterval = setInterval(() => {
          if (window.ymaps) {
            clearInterval(checkInterval);
            resolve();
          }
        }, 100);

        // Таймаут на случай, если скрипт не загрузится
        setTimeout(() => {
          clearInterval(checkInterval);
          reject(new Error('Timeout waiting for Yandex Maps script'));
        }, 10000);

        return;
      }

      this.scriptLoaded = true;

      // Создаем элемент скрипта
      const script = document.createElement('script');
      script.type = 'text/javascript';
      
      // Используем API ключ или демо-режим
      if (this.apiKey) {
        script.src = `https://api-maps.yandex.ru/2.1/?apikey=${this.apiKey}&lang=ru_RU`;
        } else {
        // Демо-режим без API ключа (ограниченная функциональность)
        script.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU';
        }
      
      script.async = true;

      // Обработчики загрузки
      script.onload = () => {
        this.scriptLoaded = false;
        resolve();
      };

      script.onerror = (error) => {
        this.scriptLoaded = false;
        reject(new Error('Failed to load Yandex Maps script'));
      };

      // Добавляем скрипт в head
      document.head.appendChild(script);
    });
  }

  async init(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      this.loadScript()
        .then(() => {
          if (!window.ymaps || !window.ymaps.ready) {
            reject(new Error('Yandex Maps not loaded properly'));
            return;
          }
          
          window.ymaps.ready(() => {
            this.isInitialized = true;
            resolve();
          });
        })
        .catch((error) => {
          this.initPromise = null; // Сбрасываем промис при ошибке
          reject(error);
        });
    });

    return this.initPromise;
  }

  async getRoute(points: Array<[number, number]>): Promise<Array<[number, number]>> {
    if (!this.isInitialized) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!window.ymaps || !window.ymaps.multiRouter) {
        reject(new Error('Yandex Maps API не загружен или MultiRoute недоступен'));
        return;
      }

      const referencePoints = points.map(p => [p[0], p[1]] as [number, number]);
      const multiRoute = new window.ymaps.multiRouter.MultiRoute(
        { referencePoints },
        {
          routingMode: 'auto',
          boundsAutoApply: false,
          wayPointDraggable: false,
          viaPointDraggable: false
        }
      );

      const timeout = setTimeout(() => {
        reject(new Error('Timeout waiting for route'));
      }, 10000);

      multiRoute.model.events.add('requestsuccess', () => {
        clearTimeout(timeout);
        try {
          const active = multiRoute.getActiveRoute();
          const paths = active.getPaths();
          if (paths.getLength() > 0) {
            const path = paths.get(0);
            const segments = path.getSegments() || [];
            const allCoords: Array<[number, number]> = [];
            
            segments.forEach((seg: any) => {
              const coords: number[][] = seg?.geometry?.getCoordinates?.() || [];
              coords.forEach((c: number[]) => {
                if (Array.isArray(c) && c.length >= 2) {
                  const lon = c[0];
                  const lat = c[1];
                  if (Number.isFinite(lon) && Number.isFinite(lat)) {
                    allCoords.push([lon, lat]);
                  }
                }
              });
            });
            
            if (allCoords.length > 1) {
              resolve(allCoords);
            } else {
              reject(new Error('Недостаточно точек в маршруте'));
            }
          } else {
            reject(new Error('Маршрут не найден'));
          }
        } catch (err) {
          reject(err);
        }
      });

      multiRoute.model.events.add('requestfail', () => {
        clearTimeout(timeout);
        reject(new Error('Route request failed'));
      });
    });
  }

  async searchPlaces(query: string, bounds?: [[number, number], [number, number]]): Promise<Place[]> {
    await this.init();
    return new Promise((resolve, reject) => {
      const searchControl = new (window as any).ymaps.control.SearchControl({
        options: {
          provider: 'yandex#search',
          boundedBy: bounds,
          strictBounds: !!bounds
        }
      });

      searchControl.search(query)
        .then((res: any) => {
          const geoObjects = res.geoObjects;
          const places: Place[] = [];
          geoObjects.each((obj: any) => {
            const place: Place = {
              name: obj.properties.get('name'),
              coordinates: obj.geometry.getCoordinates()
            };
            places.push(place);
          });
          resolve(places);
        })
        .catch(reject);
    });
  }

  async getPlaceDetails(coordinates: [number, number]): Promise<Place | null> {
    await this.init();
    return new Promise((resolve, reject) => {
      (window as any).ymaps.geocode(`${coordinates[0]},${coordinates[1]}`, {
        results: 1,
        kind: 'house'
      }).then((res: any) => {
        const firstGeoObject = res.geoObjects.get(0);
        if (!firstGeoObject) {
          reject(new Error('Место не найдено'));
          return;
        }
        const details: Place = {
          name: firstGeoObject.properties.get('name'),
          coordinates: firstGeoObject.geometry.getCoordinates() // Yandex Maps возвращает [долгота, широта]
        };
        resolve(details);
      }).catch(reject);
    });
  }

  async searchNearbyOrganizations(
    coordinates: [number, number],
    type: string,
    radius: number = 1000
  ): Promise<Place[]> {
    try {
      await this.init();
      return new Promise((resolve, reject) => {
        const searchControl = new window.ymaps.control.SearchControl({
          options: {
            provider: 'yandex#search',
            boundedBy: this.getBoundsFromPoint(coordinates, radius)
          }
        });

        searchControl.search(type)
          .then((res: any) => {
            const places: Place[] = [];
            res.geoObjects.each((org: any) => {
              const place: Place = {
                name: org.properties.get('name'),
                coordinates: org.geometry.getCoordinates() // Yandex Maps возвращает [долгота, широта]
              };
              places.push(place);
              });
            resolve(places);
          })
          .catch((error: any) => {
            reject(error);
          });
      });
    } catch (error) {
      throw error;
    }
  }

  private getBoundsFromPoint(coordinates: [number, number], radius: number): [[number, number], [number, number]] {
    // coordinates приходят в формате [долгота, широта] от Yandex Maps
    const [lon, lat] = coordinates; // Исправлено: [долгота, широта]
    const latRadian = (lat * Math.PI) / 180;
    const degLatKm = 111.32 * 1000; // длина градуса широты в метрах
    const degLonKm = (111.32 * Math.cos(latRadian)) * 1000; // длина градуса долготы в метрах
    const deltaLat = radius / degLatKm;
    const deltaLon = radius / degLonKm;
    return [
      [lon - deltaLon, lat - deltaLat], // [долгота, широта]
      [lon + deltaLon, lat + deltaLat]  // [долгота, широта]
    ];
  }
}

export const yandexMapsService = new YandexMapsService();

// Добавляем типы для глобального объекта ymaps
declare global {
  interface Window {
    ymaps: any;
  }
} 