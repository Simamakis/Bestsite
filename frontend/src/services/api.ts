import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3002/api', // Прямое подключение к бэкенду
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
