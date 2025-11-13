import apiClient from '../api/apiClient';
import { Route } from '../types/route';

// Интерфейс для API ответа
export interface RouteApiData {
  id: string;
  title: string;
  description?: string;
  coordinates: [number, number][];
  distance?: number;
  duration?: string;
  author_id: string;
  created_at: string;
  updated_at: string;
}

// Функция для преобразования API данных в Route
const transformApiDataToRoute = (apiData: RouteApiData): Route => {
  return {
    id: apiData.id,
    title: apiData.title,
    description: apiData.description,
    points: apiData.coordinates.map((coord, index) => ({
      id: `${apiData.id}-point-${index}`,
      latitude: coord[0],  // первый элемент - latitude
      longitude: coord[1], // второй элемент - longitude
      title: `Точка ${index + 1}`,
      description: ''
    })),
    totalDistance: apiData.distance,
    estimatedDuration: apiData.duration ? parseInt(apiData.duration) : undefined,
    createdAt: apiData.created_at,
    updatedAt: apiData.updated_at
  };
};

export const getRouteById = async (routeId: string): Promise<Route | null> => {
  try {
    console.log('🔍 routeService.getRouteById: Запрос маршрута с ID:', routeId);
    const response = await apiClient.get(`/routes/${routeId}`);
    console.log('🔍 routeService.getRouteById: Ответ сервера:', response.data);
    
    if (response.data) {
      return transformApiDataToRoute(response.data);
    }
    return null;
  } catch (error) {
    console.error('🔍 routeService.getRouteById: Ошибка загрузки маршрута по ID:', error);
    return null;
  }
};

// Функция для получения всех маршрутов
export const getAllRoutes = async (): Promise<Route[]> => {
  try {
    console.log('🔍 routeService.getAllRoutes: Запрос всех маршрутов');
    const response = await apiClient.get('/routes');
    console.log('🔍 routeService.getAllRoutes: Ответ сервера:', response.data);
    
    if (response.data && Array.isArray(response.data)) {
      return response.data.map(transformApiDataToRoute);
    }
    return [];
  } catch (error) {
    console.error('🔍 routeService.getAllRoutes: Ошибка загрузки маршрутов:', error);
    return [];
  }
};

// Экспортируем объект сервиса для совместимости
export const routeService = {
  getRouteById,
  getAllRoutes
};

// Экспортируем типы для совместимости
export type RouteData = Route;