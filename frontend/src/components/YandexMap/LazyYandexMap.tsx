import React, { Suspense } from 'react';
import YandexMap from './YandexMap';

interface LazyYandexMapProps {
  center: [number, number];
  zoom: number;
  markers?: Array<{
    id: number;
    coordinates: [number, number];
    title: string;
    description?: string;
  }>;
  onMapClick?: (coordinates: [number, number]) => void;
}

const LazyYandexMap: React.FC<LazyYandexMapProps> = (props) => {
  return (
    <Suspense fallback={
      <div style={{
        width: '100%',
        height: '100%',
        minHeight: '500px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f5f5f5'
      }}>
        <div>Загрузка карты...</div>
      </div>
    }>
      <YandexMap {...props} />
    </Suspense>
  );
};

export default LazyYandexMap; 