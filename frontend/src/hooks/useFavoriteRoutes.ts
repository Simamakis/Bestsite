import { useState, useEffect } from 'react';
import { Route } from '../types/route';

// Хук для работы с избранными маршрутами
export const useFavoriteRoutes = () => {
  const [favoriteRoutes, setFavoriteRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Загрузка избранных маршрутов
  const loadFavoriteRoutes = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // TODO: Заменить на реальный API вызов
      // const response = await apiClient.get('/routes/favorites');
      // setFavoriteRoutes(response.data);
      
      // Пока используем заглушку для тестирования
      const mockRoutes: Route[] = [
        {
          id: 'test-route-vladimir-kazan-ufa-magnitogorsk',
          title: 'Владимир → Казань → Уфа → Магнитогорск',
          description: 'Путешествие по историческим городам России',
          category: 'culture',
          tags: ['история', 'культура', 'города'],
          points: [
            {
              id: 'vladimir',
              latitude: 56.1296,
              longitude: 40.4070,
              title: 'Владимир',
              description: 'Древний город с белокаменными соборами'
            },
            {
              id: 'kazan',
              latitude: 55.7887,
              longitude: 49.1221,
              title: 'Казань',
              description: 'Столица Татарстана'
            },
            {
              id: 'ufa',
              latitude: 54.7388,
              longitude: 55.9721,
              title: 'Уфа',
              description: 'Столица Башкортостана'
            },
            {
              id: 'magnitogorsk',
              latitude: 53.4186,
              longitude: 59.0472,
              title: 'Магнитогорск',
              description: 'Город на Урале'
            }
          ],
          waypoints: [
            {
              marker_id: 'vladimir',
              order_index: 1,
              notes: 'Древний город с белокаменными соборами'
            },
            {
              marker_id: 'kazan',
              order_index: 2,
              notes: 'Столица Татарстана'
            },
            {
              marker_id: 'ufa',
              order_index: 3,
              notes: 'Столица Башкортостана'
            },
            {
              marker_id: 'magnitogorsk',
              order_index: 4,
              notes: 'Город на Урале'
            }
          ],
          totalDistance: 1800,
          estimatedDuration: 14,
          difficulty: 'medium',
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
          rating: 4.8
        }
      ];
      
      setFavoriteRoutes(mockRoutes);
    } catch (err) {
      setError('Ошибка загрузки избранных маршрутов');
      } finally {
      setLoading(false);
    }
  };

  // Получение маршрута по ID
  const getRouteById = (routeId: string): Route | undefined => {
    return favoriteRoutes.find(route => route.id === routeId);
  };

  // Добавление маршрута в избранное
  const addToFavorites = async (route: Route) => {
    try {
      // TODO: API вызов для добавления в избранное
      // await apiClient.post(`/routes/${route.id}/favorite`);
      
      setFavoriteRoutes(prev => [...prev, { ...route, isFavorite: true }]);
    } catch (err) {
      }
  };

  // Удаление из избранного
  const removeFromFavorites = async (routeId: string) => {
    try {
      // TODO: API вызов для удаления из избранного
      // await apiClient.delete(`/routes/${routeId}/favorite`);
      
      setFavoriteRoutes(prev => prev.filter(route => route.id !== routeId));
    } catch (err) {
      }
  };

  // Загружаем маршруты при монтировании
  useEffect(() => {
    loadFavoriteRoutes();
  }, []);

  return {
    favoriteRoutes,
    loading,
    error,
    loadFavoriteRoutes,
    getRouteById,
    addToFavorites,
    removeFromFavorites
  };
};

export default useFavoriteRoutes;

