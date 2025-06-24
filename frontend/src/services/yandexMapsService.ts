import { API_KEYS } from '../config/api';

interface Place {
  name: string;
  coordinates: [number, number];
}

interface YandexMaps {
  ready: (callback: () => void) => void;
  geocode: (query: string, options: any) => Promise<any>;
  route: (points: Array<[number, number]>, options: any) => Promise<any>;
  Map: new (element: HTMLElement, options: any) => any;
  Placemark: new (coordinates: [number, number], properties?: any, options?: any) => any;
}

class YandexMapsService {
  private apiKey: string;
  private isInitialized: boolean = false;
  private initPromise: Promise<void> | null = null;
  private scriptLoaded: boolean = false;

  constructor() {
    this.apiKey = API_KEYS.YANDEX_MAPS;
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
      script.src = `https://api-maps.yandex.ru/2.1/?apikey=${this.apiKey}&lang=ru_RU`;
      script.async = true;

      // Обработчики загрузки
      script.onload = () => {
        this.scriptLoaded = false;
        resolve();
      };

      script.onerror = () => {
        this.scriptLoaded = false;
        reject(new Error('Failed to load Yandex Maps script'));
      };

      // Добавляем скрипт в DOM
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
          window.ymaps.ready(() => {
            this.isInitialized = true;
            resolve();
          });
        })
        .catch(reject);
    });

    return this.initPromise;
  }

  async searchPlaces(query: string): Promise<Place[]> {
    if (!this.isInitialized) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      window.ymaps.geocode(query, {
        results: 5
      }).then((res: any) => {
        const places = res.geoObjects.toArray().map((place: any) => ({
          name: place.getAddressLine(),
          coordinates: place.geometry.getCoordinates()
        }));
        resolve(places);
      }).catch(reject);
    });
  }

  async getRoute(points: Array<[number, number]>): Promise<Array<[number, number]>> {
    if (!this.isInitialized) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      window.ymaps.route(points, {
        mapStateAutoApply: false
      }).then((route: any) => {
        const coordinates = route.getPaths().get(0).getCoordinates();
        resolve(coordinates);
      }).catch(reject);
    });
  }

  async searchPlaces(query: string, bounds?: [[number, number], [number, number]]): Promise<Place[]> {
    try {
      await this.init();
      console.log('[YandexMapsService] Поиск мест:', query);

      return new Promise((resolve, reject) => {
        const searchControl = new window.ymaps.control.SearchControl({
          options: {
            provider: 'yandex#search',
            boundedBy: bounds,
            strictBounds: true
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
              console.log('[YandexMapsService] Найдено место:', place.name);
            });

            resolve(places);
          })
          .catch((error: any) => {
            console.error('[YandexMapsService] Ошибка поиска мест:', error);
            reject(error);
          });
      });
    } catch (error) {
      console.error('[YandexMapsService] Ошибка в searchPlaces:', error);
      throw error;
    }
  }

  async getPlaceDetails(coordinates: [number, number]): Promise<Place | null> {
    try {
      await this.init();
      console.log('[YandexMapsService] Получение деталей места:', coordinates);

      return new Promise((resolve, reject) => {
        window.ymaps.geocode(coordinates, {
          results: 1,
          kind: 'house'
        }).then((res: any) => {
          const firstGeoObject = res.geoObjects.get(0);
          if (!firstGeoObject) {
            console.warn('[YandexMapsService] Место не найдено');
            reject(new Error('Место не найдено'));
            return;
          }

          const details: Place = {
            name: firstGeoObject.properties.get('name'),
            coordinates: firstGeoObject.geometry.getCoordinates()
          };

          console.log('[YandexMapsService] Получены детали места:', details.name);
          resolve(details);
        }).catch((error: any) => {
          console.error('[YandexMapsService] Ошибка получения деталей места:', error);
          reject(error);
        });
      });
    } catch (error) {
      console.error('[YandexMapsService] Ошибка в getPlaceDetails:', error);
      throw error;
    }
  }

  async searchNearbyOrganizations(
    coordinates: [number, number],
    type: string,
    radius: number = 1000
  ): Promise<Place[]> {
    try {
      await this.init();
      console.log('[YandexMapsService] Поиск организаций:', { coordinates, type, radius });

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
                coordinates: org.geometry.getCoordinates()
              };
              places.push(place);
              console.log('[YandexMapsService] Найдена организация:', place.name);
            });
            resolve(places);
          })
          .catch((error: any) => {
            console.error('[YandexMapsService] Ошибка поиска организаций:', error);
            reject(error);
          });
      });
    } catch (error) {
      console.error('[YandexMapsService] Ошибка в searchNearbyOrganizations:', error);
      throw error;
    }
  }

  private getBoundsFromPoint(coordinates: [number, number], radius: number): [[number, number], [number, number]] {
    const [lat, lon] = coordinates;
    const earthRadius = 6378137; // радиус Земли в метрах
    
    const latRadian = (lat * Math.PI) / 180;
    const degLatKm = 111.32 * 1000; // длина градуса широты в метрах
    const degLonKm = (111.32 * Math.cos(latRadian)) * 1000; // длина градуса долготы в метрах
    
    const deltaLat = radius / degLatKm;
    const deltaLon = radius / degLonKm;
    
    return [
      [lat - deltaLat, lon - deltaLon],
      [lat + deltaLat, lon + deltaLon]
    ];
  }

  private calculateDistance(point1: [number, number], point2: [number, number]): number {
    const [lat1, lon1] = point1;
    const [lat2, lon2] = point2;
    
    const R = 6371e3; // радиус Земли в метрах
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // расстояние в метрах
  }
}

export const yandexMapsService = new YandexMapsService();

// Добавляем типы для глобального объекта ymaps
declare global {
  interface Window {
    ymaps: YandexMaps;
  }
} 