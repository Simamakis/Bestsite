import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import { LazyMap, LazyPlanner } from '../components/LazyComponents';
import { PageLoadingFallback, MapLoadingFallback } from '../components/LoadingFallback';

// УНИФИЦИРОВАННАЯ ЗАГРУЗКА - один компонент загрузки для всех случаев
const PersistentMaps: React.FC = () => {
  const location = useLocation();
  
  const isMap = location.pathname === '/map';
  const isPlanner = location.pathname === '/planner';

  // УБИРАЕМ двойную логику загрузки - используем только Suspense
  // Suspense сам управляет состоянием загрузки, не нужно дублировать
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
        {/* ЕДИНЫЙ компонент загрузки через Suspense */}
        <Suspense fallback={<MapLoadingFallback />}>
          <LazyMap />
        </Suspense>
      </div>
      <div style={{ 
        visibility: isPlanner ? 'visible' : 'hidden',
        position: isPlanner ? 'relative' : 'absolute',
        width: '100%',
        height: '100%',
        pointerEvents: isPlanner ? 'auto' : 'none'
      }}>
        {/* ЕДИНЫЙ компонент загрузки через Suspense */}
        <Suspense fallback={<PageLoadingFallback />}>
          <LazyPlanner />
        </Suspense>
      </div>
    </div>
  );
};

export default PersistentMaps;


