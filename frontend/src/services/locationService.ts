/**
 * Сервис для работы с геолокацией и определением местоположения
 */

export interface UserLocation {
  latitude: number;
  longitude: number;
  city?: string;
  region?: string;
  country?: string;
  accuracy?: number;
}

export interface LocationBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

class LocationService {
  private cachedLocation: UserLocation | null = null;
  private readonly CACHE_KEY = 'user_location';
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 часа

  /**
   * Получить текущее местоположение пользователя
   */
  async getCurrentLocation(): Promise<UserLocation> {
    // Проверяем кеш
    const cached = this.getCachedLocation();
    if (cached) {
      return cached;
    }

    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Геолокация не поддерживается браузером'));
        return;
      }

      const options: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 минут
      };

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const location: UserLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          };

          try {
            // Получаем информацию о городе
            const cityInfo = await this.getCityByCoordinates(location.latitude, location.longitude);
            location.city = cityInfo.city;
            location.region = cityInfo.region;
            location.country = cityInfo.country;

            // Кешируем результат
            this.cacheLocation(location);
            resolve(location);
          } catch (error) {
            // Возвращаем координаты без информации о городе
            this.cacheLocation(location);
            resolve(location);
          }
        },
        (error) => {
          reject(error);
        },
        options
      );
    });
  }

  /**
   * Определить город по координатам через Nominatim API
   */
  private async getCityByCoordinates(lat: number, lng: number): Promise<{
    city: string;
    region: string;
    country: string;
  }> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ru&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Ошибка запроса к Nominatim');
      }

      const data = await response.json();
      
      if (!data.address) {
        throw new Error('Адрес не найден');
      }

      const address = data.address;
      
      return {
        city: address.city || address.town || address.village || address.hamlet || 'Неизвестный город',
        region: address.state || address.region || address.province || 'Неизвестный регион',
        country: address.country || 'Россия'
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Получить границы для отображения на карте
   */
  getBoundsForLocation(location: UserLocation, zoomLevel: number = 0.1): LocationBounds {
    return {
      north: location.latitude + zoomLevel,
      south: location.latitude - zoomLevel,
      east: location.longitude + zoomLevel,
      west: location.longitude - zoomLevel
    };
  }

  /**
   * Получить границы для города (больше область)
   */
  getCityBounds(location: UserLocation): LocationBounds {
    return this.getBoundsForLocation(location, 0.2);
  }

  /**
   * Получить границы для региона (еще больше область)
   */
  getRegionBounds(location: UserLocation): LocationBounds {
    return this.getBoundsForLocation(location, 0.5);
  }

  /**
   * Кешировать местоположение
   */
  private cacheLocation(location: UserLocation): void {
    const cacheData = {
      location,
      timestamp: Date.now()
    };
    
    try {
      localStorage.setItem(this.CACHE_KEY, JSON.stringify(cacheData));
      this.cachedLocation = location;
    } catch (error) {
      }
  }

  /**
   * Получить кешированное местоположение
   */
  private getCachedLocation(): UserLocation | null {
    if (this.cachedLocation) {
      return this.cachedLocation;
    }

    try {
      const cached = localStorage.getItem(this.CACHE_KEY);
      if (!cached) return null;

      const cacheData = JSON.parse(cached);
      const isExpired = Date.now() - cacheData.timestamp > this.CACHE_DURATION;
      
      if (isExpired) {
        localStorage.removeItem(this.CACHE_KEY);
        return null;
      }

      this.cachedLocation = cacheData.location;
      return cacheData.location;
    } catch (error) {
      return null;
    }
  }

  /**
   * Очистить кеш местоположения
   */
  clearLocationCache(): void {
    localStorage.removeItem(this.CACHE_KEY);
    this.cachedLocation = null;
  }

  /**
   * Получить fallback местоположение (Москва)
   */
  getFallbackLocation(): UserLocation {
    return {
      latitude: 55.751244,
      longitude: 37.618423,
      city: 'Москва',
      region: 'Московская область',
      country: 'Россия'
    };
  }

  /**
   * Проверить, находится ли пользователь в России
   */
  isInRussia(location: UserLocation): boolean {
    return location.latitude >= 41.2 && location.latitude <= 81.9 &&
           location.longitude >= 19.6 && location.longitude <= 169.0;
  }
}

export const locationService = new LocationService();
