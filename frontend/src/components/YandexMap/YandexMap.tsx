import React, { useEffect, useRef, useState } from 'react';
import { yandexMapsService } from '../../services/yandexMapsService';

interface YandexMapProps {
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

const YandexMap: React.FC<YandexMapProps> = ({ center, zoom, markers = [], onMapClick }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    const initMap = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Инициализация сервиса Яндекс Карт
        await yandexMapsService.init();

        if (!mapRef.current) return;

        // Создание карты
        mapInstanceRef.current = new window.ymaps.Map(mapRef.current, {
          center,
          zoom,
          controls: ['zoomControl', 'fullscreenControl']
        });

        // Добавление обработчика клика по карте
        if (onMapClick) {
          mapInstanceRef.current.events.add('click', (e: any) => {
            const coords = e.get('coords') as [number, number];
            onMapClick(coords);
          });
        }

        setIsLoading(false);
      } catch (err) {
        console.error('Ошибка инициализации карты:', err);
        setError('Не удалось загрузить карту. Пожалуйста, обновите страницу.');
        setIsLoading(false);
      }
    };

    initMap();

    // Очистка при размонтировании
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.destroy();
        mapInstanceRef.current = null;
      }
    };
  }, [center, zoom, onMapClick]);

  // Обновление маркеров
  useEffect(() => {
    if (!mapInstanceRef.current || !window.ymaps) return;

    // Удаление старых маркеров
    markersRef.current.forEach(marker => {
      mapInstanceRef.current.geoObjects.remove(marker);
    });
    markersRef.current = [];

    // Добавление новых маркеров
    markers.forEach(marker => {
      const markerInstance = new window.ymaps.Placemark(
        marker.coordinates,
        {
          balloonContent: `
            <div class="marker-popup">
              <h3>${marker.title}</h3>
              ${marker.description ? `<p>${marker.description}</p>` : ''}
            </div>
          `
        },
        {
          preset: 'islands#blueStretchyIcon'
        }
      );

      mapInstanceRef.current.geoObjects.add(markerInstance);
      markersRef.current.push(markerInstance);
    });
  }, [markers]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '500px' }}>
      {isLoading && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          zIndex: 1
        }}>
          <div>Загрузка карты...</div>
        </div>
      )}
      
      {error && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          zIndex: 1,
          padding: '20px',
          textAlign: 'center'
        }}>
          <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '8px 16px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Обновить страницу
          </button>
        </div>
      )}
      
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export default YandexMap; 