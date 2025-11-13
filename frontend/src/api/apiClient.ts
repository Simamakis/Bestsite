import axios from 'axios';

// Определяем timeout в зависимости от устройства
// Для мобильных устройств увеличиваем timeout из-за медленного интернета
const getTimeout = (): number => {
  if (typeof window !== 'undefined') {
    const isMobile = window.innerWidth < 768;
    // Для мобильных устройств увеличиваем timeout до 30 секунд
    // Для десктопа оставляем 10 секунд
    return isMobile ? 30000 : 10000;
  }
  return 10000;
};

const apiClient = axios.create({
  baseURL: 'http://localhost:3002/api',
  timeout: getTimeout(),
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  },
});

// Интерсептор для автоматического добавления токена авторизации
apiClient.interceptors.request.use((config) => {
  // Берём токен из нескольких возможных ключей на случай расхождения
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('authToken') ||
    localStorage.getItem('jwt');

  // Добавляем токен только если он есть (для гостей не добавляем)
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Интерсептор для обработки ответов
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Логируем ошибку для отладки
    if (error.code === 'ECONNREFUSED' || error.message?.includes('Failed to fetch')) {
      console.error('❌ Не удалось подключиться к серверу. Убедитесь, что backend запущен на порту 3002.');
    }
    
    if (error.response?.status === 401) {
      // Автоматический logout при истечении токена только для авторизованных
      const token = localStorage.getItem('token') || localStorage.getItem('authToken') || localStorage.getItem('jwt');
      if (token) {
        localStorage.removeItem('token');
        localStorage.removeItem('authToken');
        localStorage.removeItem('jwt');
        // Не перенаправляем на /login для гостей
        console.warn('⚠️ Токен авторизации истёк');
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;

export function logFrontend(message: string, meta: any = {}) {
  }