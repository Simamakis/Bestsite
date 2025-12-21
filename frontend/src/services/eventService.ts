import apiClient from '../api/apiClient';
import { EventData } from '../types/event';

export const getEventById = async (eventId: string): Promise<EventData | null> => {
  try {
    console.log('🔍 eventService.getEventById: Запрос события с ID:', eventId);
    const response = await apiClient.get(`/events/${eventId}`);
    console.log('🔍 eventService.getEventById: Ответ сервера:', response.data);
    return response.data || null;
  } catch (error) {
    console.error('🔍 eventService.getEventById: Ошибка загрузки события по ID:', error);
    return null;
  }
};

// Функция для получения всех событий
export const getAllEvents = async (): Promise<EventData[]> => {
  try {
    console.log('🔍 eventService.getAllEvents: Запрос всех событий');
    const response = await apiClient.get('/events');
    console.log('🔍 eventService.getAllEvents: Ответ сервера:', response.data);
    return response.data || [];
  } catch (error) {
    console.error('🔍 eventService.getAllEvents: Ошибка загрузки событий:', error);
    return [];
  }
};

// Обновление события
export const updateEvent = async (eventId: string, updates: Partial<EventData & { photo_urls?: string[]; cover_image_url?: string }>): Promise<EventData | null> => {
  try {
    console.log('🔍 eventService.updateEvent: Обновление события', eventId, updates);
    
    // Преобразуем photo_urls в строку, если это массив
    const updateData: any = { ...updates };
    if (updateData.photo_urls && Array.isArray(updateData.photo_urls)) {
      updateData.photo_urls = updateData.photo_urls.join(',');
    }
    
    const response = await apiClient.put(`/events/${eventId}`, updateData);
    console.log('🔍 eventService.updateEvent: Ответ сервера:', response.data);
    return response.data || null;
  } catch (error) {
    console.error('🔍 eventService.updateEvent: Ошибка обновления события:', error);
    throw error;
  }
};

// Экспортируем функцию getEvents для совместимости
export const getEvents = async (): Promise<EventData[]> => {
  try {
    console.log('🔍 eventService.getEvents: Запрос всех событий');
    const response = await apiClient.get('/events');
    console.log('🔍 eventService.getEvents: Ответ сервера:', response.data);
    return response.data || [];
  } catch (error) {
    console.error('🔍 eventService.getEvents: Ошибка загрузки событий:', error);
    return [];
  }
};

// Получение событий на модерации
export const getPendingEvents = async (): Promise<EventData[]> => {
  try {
    const response = await apiClient.get('/events/pending');
    return response.data || [];
  } catch (error: any) {
    console.error('Ошибка загрузки событий на модерации:', error);
    if (error.response?.status === 403) {
      throw new Error('Недостаточно прав. Требуется роль администратора.');
    }
    if (error.response?.status === 401) {
      throw new Error('Требуется авторизация');
    }
    throw error;
  }
};

// Одобрение события
export const approveEvent = async (eventId: string): Promise<EventData> => {
  try {
    const response = await apiClient.post(`/events/${eventId}/approve`, {});
    return response.data.event;
  } catch (error: any) {
    console.error('Ошибка одобрения события:', error);
    if (error.response?.status === 403) {
      throw new Error('Недостаточно прав. Требуется роль администратора.');
    }
    throw error;
  }
};

// Отклонение события
export const rejectEvent = async (eventId: string, reason?: string): Promise<EventData> => {
  try {
    const response = await apiClient.post(`/events/${eventId}/reject`, { reason });
    return response.data.event;
  } catch (error: any) {
    console.error('Ошибка отклонения события:', error);
    if (error.response?.status === 403) {
      throw new Error('Недостаточно прав. Требуется роль администратора.');
    }
    throw error;
  }
};

// Экспортируем объект сервиса для совместимости
export const eventService = {
  getEventById,
  getAllEvents,
  updateEvent
};

// Экспортируем тип для совместимости
export type EventApiItem = EventData;