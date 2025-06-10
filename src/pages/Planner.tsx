import React, { useState, useCallback } from 'react';
import LazyYandexMap from '../components/YandexMap/LazyYandexMap';
import { yandexMapsService } from '../services/yandexMapsService';

interface RoutePoint {
  id: number;
  coordinates: [number, number];
  title: string;
  description?: string;
}

const Planner: React.FC = () => {
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleMapClick = useCallback((coordinates: [number, number]) => {
    setRoutePoints(prev => [
      ...prev,
      {
        id: Date.now(),
        coordinates,
        title: `Точка ${prev.length + 1}`,
        description: `Координаты: ${coordinates[0]}, ${coordinates[1]}`
      }
    ]);
  }, []);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchError(null);

    try {
      const places = await yandexMapsService.searchPlaces(searchQuery);
      if (places.length > 0) {
        const place = places[0];
        setRoutePoints(prev => [
          ...prev,
          {
            id: Date.now(),
            coordinates: place.coordinates,
            title: place.name,
            description: `Найдено по запросу: ${searchQuery}`
          }
        ]);
        setSearchQuery('');
      } else {
        setSearchError('Место не найдено');
      }
    } catch (error) {
      setSearchError('Ошибка при поиске места');
      console.error('Ошибка поиска:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const removePoint = (id: number) => {
    setRoutePoints(prev => prev.filter(point => point.id !== id));
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 bg-white shadow">
        <div className="flex gap-4">
          <div className="flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Поиск места..."
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchError && (
              <div className="mt-1 text-sm text-red-500">{searchError}</div>
            )}
          </div>
          <button
            onClick={handleSearch}
            disabled={isSearching}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {isSearching ? 'Поиск...' : 'Найти'}
          </button>
        </div>
      </div>

      <div className="flex-1 relative">
        <LazyYandexMap
          center={[55.7558, 37.6173]}
          zoom={10}
          markers={routePoints}
          onMapClick={handleMapClick}
        />
      </div>

      <div className="p-4 bg-white shadow">
        <h2 className="text-lg font-semibold mb-4">Точки маршрута</h2>
        {routePoints.length === 0 ? (
          <p className="text-gray-500">Нажмите на карту, чтобы добавить точку маршрута</p>
        ) : (
          <ul className="space-y-2">
            {routePoints.map((point) => (
              <li
                key={point.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <h3 className="font-medium">{point.title}</h3>
                  {point.description && (
                    <p className="text-sm text-gray-500">{point.description}</p>
                  )}
                </div>
                <button
                  onClick={() => removePoint(point.id)}
                  className="p-2 text-red-500 hover:text-red-600"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Planner; 