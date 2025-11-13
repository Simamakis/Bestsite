import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import { LazyMap, LazyPlanner } from '../components/LazyComponents';
import { PageLoadingFallback, MapLoadingFallback } from '../components/LoadingFallback';

// Загружаем карту только при первом переходе
const PersistentMaps: React.FC = () => {
  const location = useLocation();
  // Загружаем компоненты сразу при монтировании, чтобы избежать проблем с инициализацией
  const [hasLoadedMap, setHasLoadedMap] = useState(false);
  const [hasLoadedPlanner, setHasLoadedPlanner] = useState(false);
  
  const isMap = location.pathname === '/map';
  const isPlanner = location.pathname === '/planner';

  // Загружаем компоненты сразу при первом переходе на соответствующую страницу
  // Упрощенная логика: загружаем сразу, без дополнительных проверок
  useEffect(() => {
    if (isMap && !hasLoadedMap) {
      setHasLoadedMap(true);
    }
    if (isPlanner && !hasLoadedPlanner) {
      setHasLoadedPlanner(true);
    }
  }, [isMap, isPlanner, hasLoadedMap, hasLoadedPlanner]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Используем visibility вместо display для лучшей производительности */}
      <div style={{ 
        visibility: isMap ? 'visible' : 'hidden',
        position: isMap ? 'relative' : 'absolute',
        width: '100%',
        height: '100%',
        pointerEvents: isMap ? 'auto' : 'none'
      }}>
        {hasLoadedMap ? (
          <Suspense fallback={<MapLoadingFallback />}>
            <LazyMap />
          </Suspense>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Загрузка карты...</p>
            </div>
          </div>
        )}
      </div>
      <div style={{ 
        visibility: isPlanner ? 'visible' : 'hidden',
        position: isPlanner ? 'relative' : 'absolute',
        width: '100%',
        height: '100%',
        pointerEvents: isPlanner ? 'auto' : 'none'
      }}>
        {hasLoadedPlanner ? (
          <Suspense fallback={<PageLoadingFallback />}>
            <LazyPlanner />
          </Suspense>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Загрузка планировщика...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PersistentMaps;


