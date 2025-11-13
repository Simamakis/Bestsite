import { RouteData } from '../types/route';
import apiClient from './apiClient';

export interface CreateRouteDto {
  title: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  transport_type?: string[];
  route_data: any; // структура маршрута (например, geojson или массив точек)
  total_distance?: number;
  estimated_duration?: number;
  estimated_cost?: number;
  difficulty_level?: number;
  is_public?: boolean;
  tags?: string[];
  waypoints: Array<{
    marker_id: string;
    order_index: number;
    arrival_time?: string;
    departure_time?: string;
    duration_minutes?: number;
    notes?: string;
    is_overnight?: boolean;
  }>;
}

export interface UpdateRouteDto {
  title?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  transport_type?: string[];
  route_data?: any;
  total_distance?: number;
  estimated_duration?: number;
  estimated_cost?: number;
  difficulty_level?: number;
  is_public?: boolean;
  tags?: string[];
  waypoints?: Array<{
    marker_id: string;
    order_index: number;
    arrival_time?: string;
    departure_time?: string;
    duration_minutes?: number;
    notes?: string;
    is_overnight?: boolean;
  }>;
}

export async function getRoutes(token: string): Promise<RouteData[]> {
  const res = await apiClient.get('/routes', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  return res.data;
}

export async function createRoute(data: CreateRouteDto, token: string): Promise<RouteData> {
  const res = await apiClient.post('/routes', data, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  return res.data;
}

export async function updateRoute(id: string, data: UpdateRouteDto, token: string): Promise<RouteData> {
  const res = await apiClient.put(`/routes/${id}`, data, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  return res.data;
}

export async function deleteRoute(id: string, token: string): Promise<void> {
  await apiClient.delete(`/routes/${id}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
} 