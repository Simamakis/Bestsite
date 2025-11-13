import React, { useEffect, useRef, useState } from 'react';
import FilterTabs from '../../components/Mobile/FilterTabs';
import MobileMapSettings from '../../components/Mobile/MobileMapSettings';
import MobileFavoritesPanel from '../../components/Mobile/MobileFavoritesPanel';
import { Navigation } from 'lucide-react';
import { mapFacade, MapMarker, Route } from '../../services/mapFacade';
import { loadMapsGL } from '../../services/mapsGLLoader';
import { useFavorites } from '../../contexts/FavoritesContext';
import { useRoutePlanner } from '../../contexts/RoutePlannerContext';
import { useLocation } from 'react-router-dom';

const PlannerPage: React.FC = () => {
  const location = useLocation();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const provider = 'mapsgl'; // Используем MapsGL для мобильной версии
  const [loading, setLoading] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);
  const [activeRouteType, setActiveRouteType] = useState<string>('standard');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const favorites = useFavorites();
  const routePlanner = useRoutePlanner();

  const tabs = [
    { id: 'standard', label: 'Стандартная', icon: <Navigation className="w-4 h-4" /> },
    { id: 'fast', label: 'Быстрая', icon: <Navigation className="w-4 h-4" /> },
    { id: 'short', label: 'Короткая', icon: <Navigation className="w-4 h-4" /> },
  ];

  // Предзагружаем MapsGL
  useEffect(() => {
    loadMapsGL().catch(err => {
      console.warn('Не удалось предзагрузить MapsGL:', err);
    });
  }, []);

  // Инициализация карты
  useEffect(() => {
    if (!mapContainerRef.current) return;

    let attempts = 0;
    const maxAttempts = 20;

    const initializeMap = async () => {
      // Ждем, пока контейнер будет готов
      while ((!mapContainerRef.current || 
              mapContainerRef.current.offsetWidth === 0 || 
              mapContainerRef.current.offsetHeight === 0) && 
              attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
      }

      if (!mapContainerRef.current) return;

      try {
        setLoading(true);
        // Инициализируем карту с явным указанием OSM тайлов
        await mapFacade.initializeMap(mapContainerRef.current, {
          provider: provider,
          center: [55.7558, 37.6173], // Москва по умолчанию [lat, lon]
          zoom: 10,
          glBase: 'osm', // Используем OpenStreetMap тайлы
        });

        // Подписываемся на клики по карте для добавления точек маршрута
        mapFacade.onClick((coords: [number, number]) => {
          if (routePlanner?.addRoutePoint) {
            routePlanner.addRoutePoint({
              id: `point-${Date.now()}`,
              latitude: coords[0],
              longitude: coords[1],
              title: `Точка ${(routePlanner.routePoints?.length || 0) + 1}`,
            });
          }
        });

        setIsMapReady(true);
        setLoading(false);
      } catch (error) {
        console.error('Ошибка инициализации карты:', error);
        setLoading(false);
      }
    };

    initializeMap();

    return () => {
      // Очистка будет выполнена автоматически при размонтировании
    };
  }, [provider, routePlanner]);

  // Добавляем точки маршрута на карту
  useEffect(() => {
    if (!isMapReady || !routePlanner?.routePoints || routePlanner.routePoints.length === 0) return;

    const updateMarkers = async () => {
      try {
        // Очищаем все метки
        mapFacade.clear();

        // Добавляем метки для точек маршрута
        const markers: MapMarker[] = routePlanner.routePoints.map((point: any, index: number) => ({
          id: `point-${index}`,
          lat: point.latitude,
          lon: point.longitude,
          title: point.title || `Точка ${index + 1}`,
          category: 'route-point',
        }));

        for (const marker of markers) {
          try {
            await mapFacade.addMarker(marker);
          } catch (error) {
            console.warn(`Не удалось добавить метку ${marker.id}:`, error);
          }
        }

        // Если есть 2+ точки, строим маршрут
        if (routePlanner.routePoints.length >= 2) {
          try {
            const routePoints = routePlanner.routePoints.map((p: any) => [p.latitude, p.longitude] as [number, number]);
            const route: Route = {
              id: 'current-route',
              points: routePoints,
            };
            await mapFacade.drawRoute(route);
          } catch (error) {
            console.warn('Не удалось построить маршрут:', error);
          }
        }
      } catch (error) {
        console.error('Ошибка обновления маркеров:', error);
      }
    };

    updateMarkers();
  }, [isMapReady, routePlanner?.routePoints]);

  // Обработчик открытия настроек из TopBar (через query параметр)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('settings') === 'true') {
      setSettingsOpen(true);
    }
    if (params.get('favorites') === 'true') {
      setFavoritesOpen(true);
    }
  }, [location.search]);

  return (
    <div className="flex flex-col h-full">
      <FilterTabs 
        tabs={tabs} 
        defaultTab={activeRouteType}
        onTabChange={setActiveRouteType}
      />
      
      <MobileMapSettings
        isOpen={settingsOpen}
        mode="planner"
        onClose={() => {
          setSettingsOpen(false);
          // Убираем query параметр из URL
          const params = new URLSearchParams(location.search);
          params.delete('settings');
          window.history.replaceState({}, '', `${location.pathname}${params.toString() ? '?' + params.toString() : ''}`);
        }}
        activeFilter={activeRouteType}
        onFilterChange={(filter) => {
          setActiveRouteType(filter);
          setSettingsOpen(false);
        }}
      />
      
      <div className="flex-1 relative bg-muted min-h-0">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Загрузка карты...</p>
            </div>
          </div>
        )}
        <div 
          ref={mapContainerRef}
          className="absolute inset-0 w-full h-full"
          style={{ minHeight: '400px' }}
        />
      </div>
      
      {/* Меню избранного */}
      <MobileFavoritesPanel 
        isOpen={favoritesOpen} 
        onClose={() => {
          setFavoritesOpen(false);
          const params = new URLSearchParams(location.search);
          params.delete('favorites');
          window.history.replaceState({}, '', `${location.pathname}${params.toString() ? '?' + params.toString() : ''}`);
        }} 
      />
    </div>
  );
};

export default PlannerPage;

