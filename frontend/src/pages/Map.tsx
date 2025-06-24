import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Map from '../components/Map/Map';
import HashtagFilter, { FilterLogic } from '../components/HashtagFilter';
import { MarkerData } from '../types/marker';
import { markerService } from '../services/markerService';
import PresetDropdown from '../components/Map/PresetDropdown';
import { SearchBarContainer } from '../components/Map/Map.styles';
import { geocodingService, Place } from '../services/geocodingService';
import SearchResultsDropdown from '../components/Search/SearchResultsDropdown';

const useDebounce = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
};

const MapPage: React.FC = React.memo(() => {
  const [availableHashtags] = useState([
    '#природа',
    '#город',
    '#архитектура',
    '#еда',
    '#история',
    '#культура',
    '#развлечения',
    '#спорт'
  ]);

  const [selectedHashtags, setSelectedHashtags] = useState<string[]>([]);
  const [filterLogic, setFilterLogic] = useState<FilterLogic>('OR');
  const [allMarkers, setAllMarkers] = useState<MarkerData[]>([]);
  const [loadingMarkers, setLoadingMarkers] = useState(true);
  const [errorLoadingMarkers, setErrorLoadingMarkers] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  
  const [geocodingResults, setGeocodingResults] = useState<Place[]>([]);
  const [filteredMarkersForSearch, setFilteredMarkersForSearch] = useState<MarkerData[]>([]);

  const [flyToCoordinates, setFlyToCoordinates] = useState<[number, number] | null>(null);
  const [selectedMarkerIdForPopup, setSelectedMarkerIdForPopup] = useState<string | null>(null);

  const handlePresetSelect = (presetKey: string) => {
    setActivePreset(presetKey);
    // Здесь логика фильтрации по presetKey
  };

  useEffect(() => {
    const fetchMarkers = async () => {
      try {
        setLoadingMarkers(true);
        const fetched = await markerService.getAllMarkers();
        setAllMarkers(fetched);
      } catch (error) {
        console.error("Error fetching markers:", error);
        setErrorLoadingMarkers("Не удалось загрузить метки. Попробуйте обновить страницу.");
      } finally {
        setLoadingMarkers(false);
      }
    };
    fetchMarkers();
  }, []);

  useEffect(() => {
    const performSearch = async () => {
      if (debouncedSearchQuery.length < 3) {
        setGeocodingResults([]);
        setFilteredMarkersForSearch([]);
        setIsDropdownVisible(false);
        return;
      }

      setIsSearchLoading(true);
      setIsDropdownVisible(true);

      // Запускаем оба поиска одновременно
      const placesPromise = geocodingService.searchPlaces(debouncedSearchQuery);
      
      const q = debouncedSearchQuery.toLowerCase();
      const markersPromise = Promise.resolve(
        allMarkers.filter(marker => marker.title.toLowerCase().includes(q))
      );

      const [places, markers] = await Promise.all([placesPromise, markersPromise]);

      setGeocodingResults(places);
      setFilteredMarkersForSearch(markers);
      setIsSearchLoading(false);
    };

    performSearch();
  }, [debouncedSearchQuery, allMarkers]);

  const handlePlaceSelect = (place: Place) => {
    // Координаты от ORS приходят как [долгота, широта], а Leaflet ожидает [широта, долгота]
    setFlyToCoordinates([place.coordinates[1], place.coordinates[0]]);
    setSearchQuery(place.label); // Показываем полный адрес в поиске
    setIsDropdownVisible(false);
  };

  const handleMarkerSelect = (marker: MarkerData) => {
    setFlyToCoordinates([marker.latitude, marker.longitude]);
    setSelectedMarkerIdForPopup(marker.id);
    setSearchQuery(marker.title);
    setIsDropdownVisible(false);
  };

  const filteredMarkers = useMemo(() => {
    let markers = allMarkers;

    // Фильтрация по поисковому запросу
    if (searchQuery.trim() !== '') {
      const q = searchQuery.trim().toLowerCase();
      markers = markers.filter(marker =>
        marker.title.toLowerCase().includes(q) ||
        (marker.address && marker.address.toLowerCase().includes(q)) ||
        marker.hashtags.some(tag => tag.toLowerCase().includes(q))
      );
    }

    // Фильтрация по хэштегам
    if (selectedHashtags.length > 0) {
      const cleanSelectedHashtags = selectedHashtags.map(tag => tag.startsWith('#') ? tag.substring(1) : tag);
      markers = markers.filter(marker => {
        const markerTags = marker.hashtags.map(tag => tag.startsWith('#') ? tag.substring(1) : tag);
        if (filterLogic === 'OR') {
          return cleanSelectedHashtags.some(tag => markerTags.includes(tag));
        } else { // AND
          return cleanSelectedHashtags.every(tag => markerTags.includes(tag));
        }
      });
    }

    // Фильтрация по преднастройкам
    if (activePreset) {
      switch (activePreset) {
        case 'all':
          // Показываем все метки (по умолчанию)
          break;
        
        case 'events':
          markers = markers.filter(marker => marker.category === 'event');
          break;
        
        case 'blogs':
          markers = markers.filter(marker => marker.category === 'blog');
          break;
        
        case 'routes':
          markers = markers.filter(marker => marker.category === 'route');
          break;
        
        case 'user_poi':
          markers = markers.filter(marker => marker.category === 'user_poi');
          break;
        
        case 'chat_rooms':
          markers = markers.filter(marker => marker.category === 'chat');
          break;
        
        case 'hot':
          markers = markers.filter(marker => (marker.rating || 0) >= 4.5);
          break;
        
        case 'new':
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          markers = markers.filter(marker => new Date(marker.created_at) > weekAgo);
          break;
        
        case 'nearby':
          // TODO: Реализовать геолокацию
          break;
        
        case 'interests':
          // TODO: Реализовать на основе предпочтений пользователя
          break;
        
        default:
          break;
      }
    }

    return markers;
  }, [allMarkers, searchQuery, selectedHashtags, activePreset, filterLogic]);

  const handleMapClick = useCallback((coordinates: [number, number]) => {
    console.log('Clicked coordinates:', coordinates);
  }, []);

  const handleFilterChange = useCallback((selected: string[], logic: FilterLogic) => {
    setSelectedHashtags(selected);
    setFilterLogic(logic);
  }, []);

  const handleHashtagClickFromPopup = useCallback((hashtag: string) => {
    // Убираем '#' из тега, если он есть, для консистентности
    const cleanHashtag = hashtag.startsWith('#') ? hashtag.substring(1) : hashtag;
    
    setSelectedHashtags(prevSelected => {
      if (prevSelected.includes(cleanHashtag)) {
        return prevSelected.filter(tag => tag !== cleanHashtag);
      } else {
        return [...prevSelected, cleanHashtag];
      }
    });
  }, []);

  return (
    <div className="h-full bg-gray-50">
      <div className="container mx-auto px-4 py-6">
        <div className="bg-white rounded-lg shadow h-[600px] relative flex flex-col items-stretch p-6 transition-all duration-300">
          <div className="mb-4">
            <h2 className="font-bold text-2xl text-center sm:text-left">
              Карта интересных мест
            </h2>
          </div>
        
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-grow">
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="text-lg font-semibold mb-3">Хэштеги</h3>
                <HashtagFilter
                  hashtags={availableHashtags.map(h => h.replace('#', ''))}
                  selectedHashtags={selectedHashtags}
                  onFilterChange={handleFilterChange}
                  initialLogic={filterLogic}
                />
                
                <div className="mt-4">
                  <h3 className="text-lg font-semibold mb-3">Категории</h3>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" className="form-checkbox" />
                      <span>Природа</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" className="form-checkbox" />
                      <span>Достопримечательности</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" className="form-checkbox" />
                      <span>Рестораны</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" className="form-checkbox" />
                      <span>Развлечения</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="lg:col-span-3">
              <div className="bg-white rounded-lg shadow">
                <div
                  className="grid"
                  style={{
                    gridTemplateRows: 'auto 1fr',
                    gridTemplateColumns: '1fr',
                    width: '100%',
                    height: '100%',
                  }}
                >
                  {/* Панель управления */}
                  <div
                    className="flex items-end"
                    style={{
                      width: '100%',
                      padding: '0 24px',
                    }}
                  >
                    {/* Кнопка слева */}
                    <div className="flex-none">
                      <PresetDropdown onPresetSelect={handlePresetSelect} activePreset={activePreset} />
                    </div>

                    {/* Spacer, который прижимает поиск вправо */}
                    <div className="flex-grow" />

                    {/* Поиск справа, ровно 1/3 ширины */}
                    <div style={{ flex: '0 0 33.3333%', position: 'relative' }}>
                      <SearchBarContainer style={{ width: '100%' }}>
                        <input
                          type="text"
                          className="w-full"
                          style={{
                            border: 'none',
                            outline: 'none',
                            background: 'transparent',
                            fontSize: '1.1em',
                          }}
                          placeholder="Поиск мест или меток..."
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          onFocus={() => { if(searchQuery.length > 0) setIsDropdownVisible(true); }}
                          onBlur={() => {
                              // Небольшая задержка, чтобы успел сработать клик по элементу списка
                              setTimeout(() => setIsDropdownVisible(false), 200);
                          }}
                        />
                      </SearchBarContainer>
                      {isDropdownVisible && (
                        <SearchResultsDropdown
                            loading={isSearchLoading}
                            places={geocodingResults}
                            markers={filteredMarkersForSearch}
                            onPlaceSelect={handlePlaceSelect}
                            onMarkerSelect={handleMarkerSelect}
                        />
                      )}
                    </div>
                  </div>
          {/* Карта */}
                  <div style={{ width: '100%', padding: '16px 24px 24px 24px' }}>
                    {loadingMarkers ? (
                      <div className="flex items-center justify-center h-full text-gray-600">Загрузка меток...</div>
                    ) : errorLoadingMarkers ? (
                      <div className="flex flex-col items-center justify-center h-full text-red-600">
                        <p>{errorLoadingMarkers}</p>
                        <button onClick={() => window.location.reload()} className="mt-2 px-4 py-2 bg-blue-500 text-white rounded">Повторить</button>
                      </div>
                    ) : (
                      <div className="h-[500px]">
              <Map
                center={[55.75, 37.61]}
                zoom={10}
                          markers={filteredMarkers}
                          onMapClick={handleMapClick}
                          onHashtagClickFromPopup={handleHashtagClickFromPopup}
                          flyToCoordinates={flyToCoordinates}
                          selectedMarkerIdForPopup={selectedMarkerIdForPopup}
              />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default MapPage; 