import React, { useEffect, useRef, useState, useCallback, Suspense, lazy } from 'react';
import FilterTabs from '../../components/Mobile/FilterTabs';
import MobileMapSettings from '../../components/Mobile/MobileMapSettings';
import MobileFavoritesPanel from '../../components/Mobile/MobileFavoritesPanel';
import { MapPin, Star, Compass } from 'lucide-react';
import { markerService } from '../../services/markerService';
import { MarkerData } from '../../types/marker';
import { useFavorites } from '../../contexts/FavoritesContext';
import { useLocation } from 'react-router-dom';

// Lazy load тяжелого компонента карты
const MapComponent = lazy(() => import('../../components/Map/Map'));

const MapPage: React.FC = () => {
  const location = useLocation();
  const [markers, setMarkers] = useState<MarkerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMarkerIdForPopup, setSelectedMarkerIdForPopup] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const favorites = useFavorites();

  const tabs = [
    { id: 'all', label: 'Все', icon: <MapPin className="w-4 h-4" /> },
    { id: 'favorites', label: 'Избранное', icon: <Star className="w-4 h-4" /> },
    { id: 'nearby', label: 'Рядом', icon: <Compass className="w-4 h-4" /> },
  ];

  // Загружаем метки
  useEffect(() => {
    let cancelled = false;

    const loadMarkers = async () => {
      try {
        setLoading(true);
        const response = await markerService.getAllMarkers();
        if (!cancelled) {
          setMarkers(response || []);
        }
      } catch (error) {
        console.error('Ошибка загрузки меток:', error);
        if (!cancelled) {
          setMarkers([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadMarkers();

    return () => {
      cancelled = true;
    };
  }, []);

  // Объединяем метки с избранными
  const allMarkers = React.useMemo(() => {
    const favoriteMarkers: MarkerData[] = (favorites?.favoritePlaces || [])
      .filter(place => {
        const hasLatLon = place.latitude !== undefined && place.longitude !== undefined;
        const notInMarkers = !markers.some(m => m.id === place.id);
        return hasLatLon && notInMarkers;
      })
      .map(place => ({
        id: place.id,
        latitude: place.latitude!,
        longitude: place.longitude!,
        title: place.name || '',
        category: (place as any).category || (place as any).type || 'default',
        description: (place as any).description || place.location || undefined,
        rating: 0,
        rating_count: 0,
        photo_urls: [],
        hashtags: [],
        author_name: 'User',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        likes_count: 0,
        comments_count: 0,
        shares_count: 0,
      } as MarkerData));

    return [...markers, ...favoriteMarkers];
  }, [markers, favorites]);

  const handleAddToFavorites = useCallback((marker: MarkerData) => {
    if (favorites?.addToFavorites) {
      favorites.addToFavorites(marker);
    }
  }, [favorites]);

  const handleMapClick = useCallback((coords: [number, number]) => {
    // Обработка клика по карте
  }, []);

  // Фильтруем метки в зависимости от активного фильтра
  const filteredMarkers = React.useMemo(() => {
    if (activeFilter === 'favorites') {
      return allMarkers.filter(marker => 
        favorites?.favoritePlaces?.some(p => p.id === marker.id)
      );
    }
    if (activeFilter === 'nearby') {
      // TODO: Реализовать фильтр "Рядом" на основе геолокации
      return allMarkers;
    }
    return allMarkers;
  }, [allMarkers, activeFilter, favorites]);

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
        defaultTab={activeFilter}
        onTabChange={setActiveFilter}
      />
      
      <MobileMapSettings
        isOpen={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          // Убираем query параметр из URL
          const params = new URLSearchParams(location.search);
          params.delete('settings');
          window.history.replaceState({}, '', `${location.pathname}${params.toString() ? '?' + params.toString() : ''}`);
        }}
        activeFilter={activeFilter}
        onFilterChange={(filter) => {
          setActiveFilter(filter);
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
        <div className="absolute inset-0 w-full h-full">
          <Suspense fallback={
            <div className="absolute inset-0 flex items-center justify-center bg-muted">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-sm text-muted-foreground">Загрузка карты...</p>
              </div>
            </div>
          }>
            <MapComponent
              center={[55.7558, 37.6173]}
              zoom={10}
              markers={filteredMarkers}
              onMapClick={handleMapClick}
              selectedMarkerIdForPopup={selectedMarkerIdForPopup}
              setSelectedMarkerIdForPopup={setSelectedMarkerIdForPopup}
              onAddToFavorites={handleAddToFavorites}
              isFavorite={(marker: MarkerData) => {
                return favorites?.favoritePlaces?.some(p => p.id === marker.id) || false;
              }}
              radius={10}
              mapSettings={{
                mapType: 'standard',
                showTraffic: false,
                showBikeLanes: false,
                showHints: false,
                themeColor: 'blue'
              }}
              filters={{
                categories: [],
                radiusOn: false,
                radius: 10,
                preset: null
              }}
              searchRadiusCenter={[55.7558, 37.6173]}
              onSearchRadiusCenterChange={() => {}}
              onHashtagClickFromPopup={() => {}}
              onAddToBlog={() => {}}
              onBoundsChange={() => {}}
              favoritesCount={favorites?.favoritePlaces?.length || 0}
              onFavoritesClick={() => {}}
              selectedMarkerIds={[]}
              zones={[]}
            />
          </Suspense>
        </div>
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

export default MapPage;

