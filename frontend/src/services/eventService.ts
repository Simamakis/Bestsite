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

// Экспортируем объект сервиса для совместимости
export const eventService = {
  getEventById,
  getAllEvents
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

// Экспортируем тип для совместимости
export type EventApiItem = EventData;