import React, { useRef, useEffect, useState } from 'react';
import Map, { Marker, Popup, Source, Layer } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import styled from 'styled-components';
import { MapPin, Navigation, Calendar } from 'lucide-react';

interface MapLibreMapProps {
  // Основные настройки
  width?: string;
  height?: string;
  center?: [number, number]; // [lng, lat]
  zoom?: number;
  
  // Данные для отображения
  markers?: Array<{
    id: string;
    coordinates: [number, number];
    title: string;
    description?: string;
  }>;
  
  routes?: Array<{
    id: string;
    coordinates: [number, number][];
    title: string;
    description?: string;
  }>;
  
  events?: Array<{
    id: string;
    coordinates: [number, number];
    title: string;
    description?: string;
    date: string;
    time?: string;
    location?: string;
  }>;
  
  // Стили
  mapStyle?: string;
  markerColor?: string;
  routeColor?: string;
  
  // Интерактивность
  interactive?: boolean;
  showControls?: boolean;
  showPopup?: boolean;
}

const MapContainer = styled.div<{ width: string; height: string }>`
  width: ${props => props.width};
  height: ${props => props.height};
  border-radius: 8px;
  overflow: hidden;
  position: relative;
`;

const CustomMarker = styled.div<{ color: string }>`
  width: 40px;
  height: 40px;
  background: ${props => props.color};
  border: 3px solid white;
  border-radius: 50%;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: transform 0.2s;
  
  &:hover {
    transform: scale(1.2);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5);
  }
`;

const PopupContent = styled.div`
  padding: 8px;
  min-width: 150px;
`;

const PopupTitle = styled.div`
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 4px;
  color: #1f2937;
`;

const PopupDescription = styled.div`
  font-size: 12px;
  color: #6b7280;
  line-height: 1.4;
`;

const MapLibreMap: React.FC<MapLibreMapProps> = ({
  width = '100%',
  height = '300px',
  center,
  zoom = 10,
  markers = [],
  routes = [],
  events = [],
  mapStyle = (window as any)?.__MAPGL_STYLE || 'https://demotiles.maplibre.org/style.json',
  markerColor = '#3b82f6',
  routeColor = '#ef4444',
  interactive = true,
  showControls = true,
  showPopup = true
}) => {
  const mapRef = useRef<any>(null);
  
  // Валидация координат
  const validateCoordinates = (lng: any, lat: any): boolean => {
    if (lng === undefined || lat === undefined) {
      console.error('Invalid coordinates: undefined values', { lng, lat });
      return false;
    }
    
    if (typeof lng !== 'number' || typeof lat !== 'number') {
      console.error('Coordinates must be numbers', { lng, lat });
      return false;
    }
    
    if (isNaN(lng) || isNaN(lat)) {
      console.error('Coordinates are NaN', { lng, lat });
      return false;
    }
    
    if (Math.abs(lng) > 180 || Math.abs(lat) > 90) {
      console.error('Coordinates out of bounds', { lng, lat });
      return false;
    }
    
    return true;
  };

  // Нормализация пары координат в формат [lng, lat]
  const normalizeLngLat = (a: any, b: any): [number, number] | null => {
    const x = Number(a);
    const y = Number(b);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    // Случай [lng, lat]
    if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return [x, y];
    // Случай [lat, lng] → меняем местами
    if (Math.abs(x) <= 90 && Math.abs(y) <= 180) return [y, x];
    return null;
  };

  // Определяем центр карты на основе данных
  const getMapCenter = (): [number, number] => {
    if (center && validateCoordinates(center[0], center[1])) {
      return center;
    }
    
    if (markers.length > 0 && validateCoordinates(markers[0].coordinates[0], markers[0].coordinates[1])) {
      return markers[0].coordinates;
    }
    
    if (routes.length > 0 && routes[0].coordinates.length > 0 && 
        validateCoordinates(routes[0].coordinates[0][0], routes[0].coordinates[0][1])) {
      return routes[0].coordinates[0];
    }
    
    if (events.length > 0 && validateCoordinates(events[0].coordinates[0], events[0].coordinates[1])) {
      return events[0].coordinates;
    }
    
    return [37.6173, 55.7558]; // Москва по умолчанию
  };
  
  const mapCenter = getMapCenter();
  
  const [viewState, setViewState] = useState({
    longitude: mapCenter[0],
    latitude: mapCenter[1],
    zoom: zoom
  });
  
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);
  const [autoRoutes, setAutoRoutes] = useState<Array<{ id: string; coordinates: [number, number][]; title: string; description?: string }>>([]);

  // Автоматически центрируем карту на данных
  useEffect(() => {
    console.log('MapLibreMap - markers:', markers);
    console.log('MapLibreMap - routes:', routes);
    console.log('MapLibreMap - events:', events);
    
    const newCenter = getMapCenter();
    console.log('MapLibreMap - new center:', newCenter);
    
    // Безопасное обновление состояния
    if (validateCoordinates(newCenter[0], newCenter[1])) {
      setViewState(prev => ({
        ...prev,
        longitude: newCenter[0],
        latitude: newCenter[1]
      }));
    } else {
      console.error('Cannot update map center with invalid coordinates:', newCenter);
    }
  }, [markers, routes, events]);

  // Авто-построение маршрута через OSRM, если явных routes нет
  useEffect(() => {
    let cancelled = false;
    const build = async () => {
      try {
        // Если уже есть маршруты во входных данных — используем их
        if (Array.isArray(routes) && routes.length > 0) {
          setAutoRoutes(routes);
          return;
        }
        // Нужно минимум 2 точки
        if (!Array.isArray(markers) || markers.length < 2) {
          setAutoRoutes([]);
          return;
        }

        // Собираем координаты маркеров в порядке списка
        const coords: [number, number][] = markers
          .map(m => normalizeLngLat(m.coordinates[0], m.coordinates[1]))
          .filter((c): c is [number, number] => !!c);
        if (coords.length < 2) { setAutoRoutes([]); return; }

        // Формируем запрос к публичному OSRM (демо)
        const path = coords.map(([lng, lat]) => `${lng},${lat}`).join(';');
        const url = `https://router.project-osrm.org/route/v1/driving/${path}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (!res.ok) { setAutoRoutes([{ id: 'straight', coordinates: coords, title: 'Маршрут', description: 'Прямая линия (fallback)' }]); return; }
        const data = await res.json();
        const geometry = data?.routes?.[0]?.geometry;
        const line: [number, number][] = Array.isArray(geometry?.coordinates) ? geometry.coordinates : coords;
        if (!cancelled) {
          setAutoRoutes([{ id: 'osrm', coordinates: line, title: 'Маршрут', description: 'OSRM' }]);
        }
      } catch {
        // Fallback на прямую линию между точками
        try {
          const coords: [number, number][] = markers
            .map(m => normalizeLngLat(m.coordinates[0], m.coordinates[1]))
            .filter((c): c is [number, number] => !!c);
          if (coords.length >= 2) setAutoRoutes([{ id: 'straight', coordinates: coords, title: 'Маршрут', description: 'Fallback' }]);
        } catch { setAutoRoutes([]); }
      }
    };
    build();
    return () => { cancelled = true; };
  }, [markers, routes]);

  // Создаем GeoJSON для маршрутов (с нормализацией координат)
  const effectiveRoutes = (Array.isArray(routes) && routes.length > 0) ? routes : autoRoutes;
  const routeGeoJSON = effectiveRoutes.map(route => {
    console.log('Creating GeoJSON for route:', route.id, 'coordinates:', route.coordinates);
    
    // Если координат меньше 2, не создаем маршрут
    if (!route.coordinates || route.coordinates.length < 2) {
      console.warn('Route has insufficient coordinates:', route.id, route.coordinates);
      return null;
    }
    
    // Проверяем валидность координат + нормализуем [lng,lat]
    const validCoordinates = route.coordinates
      .map(coord => coord && coord.length === 2 ? normalizeLngLat(coord[0], coord[1]) : null)
      .filter((c): c is [number, number] => Array.isArray(c) && c.length === 2);
    
    if (validCoordinates.length < 2) {
      console.warn('Route has no valid coordinates:', route.id, route.coordinates);
      return null;
    }
    
    return {
      type: 'Feature' as const,
      properties: {
        id: route.id,
        title: route.title,
        description: route.description
      },
      geometry: {
        type: 'LineString' as const,
        coordinates: validCoordinates
      }
    };
  }).filter(Boolean); // Убираем null значения

  // Безопасные координаты для рендеринга
  const safeViewState = {
    ...viewState,
    longitude: validateCoordinates(viewState.longitude, viewState.latitude) 
      ? viewState.longitude 
      : 37.6173,
    latitude: validateCoordinates(viewState.longitude, viewState.latitude) 
      ? viewState.latitude 
      : 55.7558,
    zoom: viewState.zoom || zoom
  };

  console.log('Rendering map with safeViewState:', safeViewState);

  return (
    <MapContainer width={width} height={height}>
      <Map
        ref={mapRef}
        {...safeViewState}
        onMove={evt => {
          const newViewState = evt.viewState;
          if (validateCoordinates(newViewState.longitude, newViewState.latitude)) {
            setViewState(newViewState);
          }
        }}
        mapStyle={mapStyle}
        interactive={interactive}
        attributionControl={false}
        logoPosition="bottom-right"
      >
        {/* Маркеры мест */}
        {markers.map((marker) => {
          const norm = normalizeLngLat(marker.coordinates[0], marker.coordinates[1]);
          const [lng, lat] = norm || [NaN, NaN];
          console.log('Rendering marker:', marker.id, 'coords:', [lng, lat]);
          
          // Проверяем валидность координат
          if (isNaN(lng) || isNaN(lat) || lng === undefined || lat === undefined) {
            console.error('Invalid marker coordinates:', marker);
            return null;
          }
          
          return (
            <Marker
              key={marker.id}
              longitude={lng}
              latitude={lat}
              onClick={() => {
                const next = selectedMarker === marker.id ? null : marker.id;
                setSelectedMarker(next);
                setSelectedCoords(next ? [lng, lat] : null);
              }}
            >
              <CustomMarker color={markerColor}>
                <MapPin size={16} />
              </CustomMarker>
            </Marker>
          );
        })}

        {/* Маркеры событий */}
        {events.map((event) => {
          const norm = normalizeLngLat(event.coordinates[0], event.coordinates[1]);
          const [lng, lat] = norm || [NaN, NaN];
          console.log('Rendering event:', event.id, 'coords:', [lng, lat]);
          
          // Проверяем валидность координат
          if (isNaN(lng) || isNaN(lat) || lng === undefined || lat === undefined) {
            console.error('Invalid event coordinates:', event);
            return null;
          }
          
          return (
            <Marker
              key={event.id}
              longitude={lng}
              latitude={lat}
              onClick={() => {
                const next = selectedMarker === event.id ? null : event.id;
                setSelectedMarker(next);
                setSelectedCoords(next ? [lng, lat] : null);
              }}
            >
              <CustomMarker color="#10b981">
                <Calendar size={16} />
              </CustomMarker>
            </Marker>
          );
        })}

        {/* Маршруты */}
        {routeGeoJSON.map((route, index) => {
          if (!route) return null;
          
          return (
            <Source key={route.properties.id} id={`route-${route.properties.id}`} type="geojson" data={route}>
              {/* Белый контур ПОД цветной линией */}
              <Layer
                id={`route-outline-${route.properties.id}`}
                type="line"
                paint={{
                  'line-color': '#ffffff',
                  'line-width': 6,
                  'line-opacity': 1
                }}
              />
              {/* Цветная линия ПОВЕРХ белого контура */}
              <Layer
                id={`route-line-${route.properties.id}`}
                type="line"
                paint={{
                  'line-color': routeColor,
                  'line-width': 4,
                  'line-opacity': 0.8
                }}
              />
            </Source>
          );
        })}

        {/* Попапы */}
        {showPopup && selectedMarker && selectedCoords && (
          <Popup
            longitude={selectedCoords[0]}
            latitude={selectedCoords[1]}
            onClose={() => setSelectedMarker(null)}
            closeButton={true}
            closeOnClick={false}
            anchor="bottom"
            offset={[0, -10]}
          >
            <PopupContent>
              {(() => {
                const marker = markers.find(m => m.id === selectedMarker);
                const event = events.find(e => e.id === selectedMarker);
                
                if (marker) {
                  return (
                    <>
                      <PopupTitle>{marker.title}</PopupTitle>
                      {marker.description && (
                        <PopupDescription>{marker.description}</PopupDescription>
                      )}
                    </>
                  );
                }
                
                if (event) {
                  return (
                    <>
                      <PopupTitle>{event.title}</PopupTitle>
                      {event.description && (
                        <PopupDescription>{event.description}</PopupDescription>
                      )}
                      {event.date && (
                        <PopupDescription>
                          📅 {new Date(event.date).toLocaleDateString()}
                          {event.time && ` в ${event.time}`}
                        </PopupDescription>
                      )}
                      {event.location && (
                        <PopupDescription>📍 {event.location}</PopupDescription>
                      )}
                    </>
                  );
                }
                
                return null;
              })()}
            </PopupContent>
          </Popup>
        )}
      </Map>
    </MapContainer>
  );
};

export default MapLibreMap;