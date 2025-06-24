import axios from 'axios';

// Предполагаем, что ваш бэкенд запущен на порту 3000
const API_URL = 'http://localhost:3000/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Можно добавить интерсепторы для автоматического добавления токена авторизации
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token'); // Пример получения токена
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;