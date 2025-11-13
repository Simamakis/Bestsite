import ReactDOM from 'react-dom/client'
import App from './App'

// Критические стили загружаем сразу
import './index.css'
import './styles/popup.css'

// Стили Leaflet загружаем динамически только когда нужны
// import 'leaflet/dist/leaflet.css'
// import 'leaflet.markercluster/dist/MarkerCluster.css'
// import 'leaflet.markercluster/dist/MarkerCluster.Default.css'

import { logFrontend } from './api/apiClient';
import ErrorBoundary from './components/ErrorBoundary';

window.onerror = function (msg, url, line, col, error) {
  // Игнорируем ошибки message channel (обычно от расширений браузера)
  if (typeof msg === 'string' && msg.includes('message channel closed')) {
    return true; // Предотвращаем вывод ошибки
  }
  logFrontend(`JS Error: ${msg} at ${url}:${line}:${col}`, { stack: error?.stack });
};

// Глобальный обработчик необработанных промисов (для ошибок message channel)
window.addEventListener('unhandledrejection', (event) => {
  // Игнорируем ошибки message channel (обычно от расширений браузера)
  if (event.reason && typeof event.reason === 'object' && 
      (event.reason.message?.includes('message channel closed') ||
       event.reason.message?.includes('runtime.lastError'))) {
    event.preventDefault();
    return;
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)
