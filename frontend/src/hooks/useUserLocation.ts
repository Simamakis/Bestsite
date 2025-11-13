import { useState, useEffect, useCallback } from 'react';
import { locationService, UserLocation, LocationBounds } from '../services/locationService';
import { useAuth } from '../contexts/AuthContext';

interface UseUserLocationReturn {
  location: UserLocation | null;
  bounds: LocationBounds | null;
  loading: boolean;
  error: string | null;
  refreshLocation: () => Promise<void>;
  clearLocation: () => void;
}

export const useUserLocation = (): UseUserLocationReturn => {
  const { user, updatePreferredLocation } = useAuth();
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [bounds, setBounds] = useState<LocationBounds | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshLocation = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Сначала проверяем сохраненные предпочтения пользователя
      if (user?.preferred_location) {
        const preferredLocation: UserLocation = {
          latitude: user.preferred_location.latitude,
          longitude: user.preferred_location.longitude,
          city: user.preferred_location.city,
          region: user.preferred_location.region,
          country: 'Россия'
        };
        
        setLocation(preferredLocation);
        const cityBounds = locationService.getCityBounds(preferredLocation);
        setBounds(cityBounds);
        setLoading(false);
        return;
      }

      // Если нет сохраненных предпочтений, получаем текущее местоположение
      const userLocation = await locationService.getCurrentLocation();
      setLocation(userLocation);
      
      // Сохраняем местоположение как предпочтительное
      if (userLocation.city && userLocation.region) {
        updatePreferredLocation({
          city: userLocation.city,
          region: userLocation.region,
          latitude: userLocation.latitude,
          longitude: userLocation.longitude
        });
      }
      
      // Устанавливаем границы для города
      const cityBounds = locationService.getCityBounds(userLocation);
      setBounds(cityBounds);
      
    } catch (err: any) {
      // Используем fallback на Москву
      const fallbackLocation = locationService.getFallbackLocation();
      setLocation(fallbackLocation);
      
      const fallbackBounds = locationService.getCityBounds(fallbackLocation);
      setBounds(fallbackBounds);
      
      setError('Не удалось определить ваше местоположение. Показана карта Москвы.');
    } finally {
      setLoading(false);
    }
  }, [user, updatePreferredLocation]);

  const clearLocation = useCallback(() => {
    locationService.clearLocationCache();
    setLocation(null);
    setBounds(null);
    setError(null);
  }, []);

  // Автоматически получаем местоположение при монтировании
  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  return {
    location,
    bounds,
    loading,
    error,
    refreshLocation,
    clearLocation
  };
};
