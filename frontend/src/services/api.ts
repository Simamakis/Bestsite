import axios from 'axios';

const api = axios.create({
  baseURL: '/api', // Используем относительный путь через Vite proxy
});

// Добавляем токен из localStorage в каждый запрос
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
