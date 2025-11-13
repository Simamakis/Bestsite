import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FilterLogic } from '../components/HashtagFilter';
import { MarkerData } from '../types/marker';
import { markerService } from '../services/markerService';
import { geocodingService, Place } from '../services/geocodingService';
import SearchResultsDropdown from '../components/Search/SearchResultsDropdown';
import { useLazyMarkers, Bounds } from '../hooks/useLazyMarkers';
import { useUserLocation } from '../hooks/useUserLocation';

import {
  FaStar, FaMap, FaCog
} from 'react-icons/fa';
import FavoritesPanel from '../components/FavoritesPanel';
import MapFilters from '../components/Map/MapFilters';
import { RouteData } from '../types/route';
import { getRoutePolyline } from '../services/routingService';
import { useFavorites } from '../contexts/FavoritesContext';
import { useRoutePlanner, RoutePoint } from '../contexts/RoutePlannerContext';
import { useNavigate } from 'react-router-dom';
import { MirrorGradientContainer, usePanelRegistration } from '../components/MirrorGradientProvider';
import { useLayoutState } from '../contexts/LayoutContext';
import { useGuest } from '../contexts/GuestContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllZones, checkPoint } from '../services/zoneService';
import { getDistanceFromLatLonInKm } from '../utils/russiaBounds';
import '../styles/GlobalStyles.css';
import '../styles/PageLayout.css';

// Импортируем компонент карты напрямую (без двойной ленивой загрузки)
import MapComponent from '../components/Map/Map';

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

interface MapPageProps {
  selectedMarkerId?: string;
  showOnlySelected?: boolean;
}

const MapPage: React.FC<MapPageProps> = React.memo(({ selectedMarkerId, showOnlySelected = false }) => {
  const { registerPanel, unregisterPanel } = usePanelRegistration();
  const guest = useGuest();
  const auth = useAuth();
  const isGuest = !auth?.user;
  
  // Регистрируем панели при монтировании компонента
  useEffect(() => {
    registerPanel(); // Левая панель с настройками
    registerPanel(); // Правая панель с избранным
    return () => {
      unregisterPanel(); // Левая панель
      unregisterPanel(); // Правая панель
    };
  }, [registerPanel, unregisterPanel]);

  // Загрузка запрещенных зон для отрисовки
  useEffect(() => {
    getAllZones().then(setZones).catch(() => {});
  }, []);

  // Состояние для выдвигающихся панелей
  const [settingsOpen, setSettingsOpen] = useState(false);
  
  const favoritesContext = useFavorites();
  const favoritesOpen = (favoritesContext as any)?.favoritesOpen ?? false;
  const setFavoritesOpen = (favoritesContext as any)?.setFavoritesOpen ?? (() => {});
  
  // Отладочная информация (только в dev режиме)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
    console.log('🔍 Favorites panel state:', { favoritesOpen, hasContext: !!favoritesContext });
    }
  }, [favoritesOpen, favoritesContext]);
  
  const [zones, setZones] = useState<Array<{ severity?: string; polygons: number[][][]; name?: string; type?: string }>>([]);
  const [showZonesLayer, setShowZonesLayer] = useState(false);
  const [selectedHashtags, setSelectedHashtags] = useState<string[]>([]);
  const [filterLogic] = useState<FilterLogic>('OR');
  const [allMarkers, setAllMarkers] = useState<MarkerData[]>([]);
  const [activePreset] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  
  // Автоматическое определение местоположения пользователя
  const { location: userLocation, bounds: userBounds, loading: locationLoading, error: locationError, refreshLocation, clearLocation } = useUserLocation();
  
  // Состояние для ленивой загрузки
  const [useLazyLoading, setUseLazyLoading] = useState(false);
  const [mapBounds, setMapBounds] = useState<Bounds | null>(userBounds);

  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  
  const [geocodingResults, setGeocodingResults] = useState<Place[]>([]);
  const [filteredMarkersForSearch, setFilteredMarkersForSearch] = useState<MarkerData[]>([]);

  const [flyToCoordinates, setFlyToCoordinates] = useState<[number, number] | null>(null);
  const [selectedMarkerIdForPopup, setSelectedMarkerIdForPopup] = useState<string | null>(null);
  // Инициализация выбора будет после объявления favoritesContext ниже
  let selectedMarkerIds: string[] = [];
  let setSelectedMarkerIds: (ids: string[]) => void = () => {};

  // Контекст хранит открытость и выбранные чекбоксы; локальная гидратация не нужна

  // Синхронизация открытости теперь внутри FavoritesContext

  // Выбор синхронизируется глобальным контекстом
  
  // Состояние для отображения загруженного маршрута
  const [routeData, setRouteData] = useState<{
    id: string;
    title: string;
    polyline: [number, number][];
    markers: any[];
  } | null>(null);

  const inputRef = React.useRef<HTMLInputElement>(null);

  // Используем тот же favoritesContext, который уже объявлен выше
  // Теперь можно получить глобальный выбор чекбоксов
  const ctxSelected = (favoritesContext as any)?.selectedMarkerIds;
  const ctxSetSelected = (favoritesContext as any)?.setSelectedMarkerIds;
  selectedMarkerIds = Array.isArray(ctxSelected) ? ctxSelected as string[] : [];
  setSelectedMarkerIds = typeof ctxSetSelected === 'function' ? ctxSetSelected as (ids: string[]) => void : (() => {});
  const favoritePlaces = favoritesContext?.favoritePlaces || [];
  // Единый источник: приводим избранные места к MarkerData, как в Planner
  const favorites: MarkerData[] = favoritePlaces.map((place: any) => ({
    id: place.id,
    latitude: place.coordinates?.[0],
    longitude: place.coordinates?.[1],
    title: place.name,
    description: place.type,
    address: place.location,
    category: place.type,
    rating: Number(place.rating) || 0,
    rating_count: 0,
    photo_urls: [],
    hashtags: [],
    author_name: 'User',
    created_at: place.addedAt ? new Date(place.addedAt).toISOString() : new Date().toISOString(),
    updated_at: place.addedAt ? new Date(place.addedAt).toISOString() : new Date().toISOString(),
    likes_count: 0,
    comments_count: 0,
    shares_count: 0
  }));
  const setFavorites = favoritesContext?.setFavorites || (() => {});
  const addToFavoritesContext = favoritesContext?.addToFavorites;
  const { setRoutePoints } = useRoutePlanner() || {};
  const { setMarkerDataForBlog, setLeftContent, setRightContent } = useLayoutState() || {};
  const navigate = useNavigate();
  const [isVip] = useState(false);
  
  const [center, setCenter] = useState<[number, number]>([55.7558, 37.6176]); // Москва
  const [zoom, setZoom] = useState(6); // Зум 6 для показа центральной России

  // Получаем маршруты из FavoritesContext
  const { favoriteRoutes } = favoritesContext || { favoriteRoutes: [] };
  
  // Преобразуем FavoriteRoute в RouteData для совместимости
  const routes: RouteData[] = favoriteRoutes.map(route => ({
    id: route.id,
    title: route.title,
    description: '',
    points: route.points || [],
    waypoints: [],
    createdAt: route.addedAt.toISOString(),
    updatedAt: route.addedAt.toISOString()
  } as RouteData));

  // Черновики (draft) — то, что меняет пользователь в фильтрах/настройках
  const [draftFilters, setDraftFilters] = useState<{
    categories: string[];
    radiusOn: boolean;
    radius: number;
    preset: string | null;
  }>({
    categories: [],
    radiusOn: false,
    radius: 10,
    preset: null,
  });
  const [draftMapSettings, setDraftMapSettings] = useState({
    mapType: 'light',
    showTraffic: false,
    showBikeLanes: false,
    showHints: true,
    themeColor: 'green',
  });

  // Применённые (applied) — то, что реально отображается на карте
  const [appliedFilters, setAppliedFilters] = useState<{
    categories: string[];
    radiusOn: boolean;
    radius: number;
    preset: string | null;
  }>(draftFilters);
  const [appliedMapSettings, setAppliedMapSettings] = useState(draftMapSettings);

  // Ленивая загрузка маркеров
  const {
    markers: lazyMarkers,
    loading: lazyLoading,
    loadMarkers,
    reloadMarkers
  } = useLazyMarkers({
    categories: appliedFilters.categories,
    limit: 100
  });

  // Перезагружаем маркеры при изменении фильтров
  useEffect(() => {
    if (useLazyLoading && mapBounds) {
      reloadMarkers(mapBounds);
    }
  }, [appliedFilters.categories, useLazyLoading, mapBounds, reloadMarkers]);

  const addToFavorites = (marker: MarkerData) => {
    // Используем функцию из контекста, если она доступна
    if (addToFavoritesContext) {
      addToFavoritesContext(marker);
      return;
    }
    
    // Fallback на старую логику, если контекст недоступен
        setFavorites((prev: MarkerData[]) => {
      // Проверяем только по ID - это основная проверка на дубликаты
      const idExists = prev.some(m => m.id === marker.id);
      if (idExists) {
        return prev;
      }
      
      // Проверяем, что у метки есть ID
      if (!marker.id) {
        return prev;
      }
      
      return [...prev, marker];
    });
  };

  // Загружаем маркеры при инициализации (только если НЕ используется ленивая загрузка)
  useEffect(() => {
    // В ленивом режиме не загружаем все маркеры сразу
    if (useLazyLoading) {
      return;
    }
    
    const fetchMarkers = async () => {
      try {
        const fetched = await markerService.getAllMarkers();
        setAllMarkers(fetched);
        if (process.env.NODE_ENV === 'development') {
        console.log(`✅ Загружено маркеров: ${fetched.length}`);
        }
      } catch (error: any) {
        console.error('❌ Ошибка загрузки маркеров:', error);
        if (error.code === 'ECONNREFUSED' || error.message?.includes('Failed to fetch')) {
          console.error('💡 Убедитесь, что backend сервер запущен на порту 3002');
        }
        // Устанавливаем пустой массив, чтобы не ломать UI
        setAllMarkers([]);
      }
    };
    fetchMarkers();
  }, [useLazyLoading]); // Добавляем зависимость от useLazyLoading

  // Если передан selectedMarkerId, выделяем эту метку
  useEffect(() => {
    if (selectedMarkerId && allMarkers.length > 0) {
      const selectedMarker = allMarkers.find(marker => marker.id === selectedMarkerId);
      if (selectedMarker) {
        setSelectedMarkerIdForPopup(selectedMarkerId);
        setCenter([selectedMarker.latitude, selectedMarker.longitude]);
        setZoom(15);
        // Если showOnlySelected, скрываем панели
        if (showOnlySelected) {
          setSettingsOpen(false);
          setFavoritesOpen(false);
        }
      }
    }
  }, [selectedMarkerId, allMarkers, showOnlySelected]);

  // Обновляем центр карты и границы при получении местоположения пользователя
  useEffect(() => {
    if (userLocation) {
      setCenter([userLocation.latitude, userLocation.longitude]);
      }
  }, [userLocation]);

  useEffect(() => {
    if (userBounds) {
      setMapBounds(userBounds);
    }
  }, [userBounds]);

  // Инициализация маркеров при загрузке страницы (только для ленивого режима)
  useEffect(() => {
    if (useLazyLoading && mapBounds) {
      loadMarkers(mapBounds);
    }
  }, [useLazyLoading, mapBounds, loadMarkers]);

  // Обработчик изменения границ карты для ленивой загрузки
  const handleMapBoundsChange = useCallback((bounds: Bounds) => {
    setMapBounds(bounds);
    if (useLazyLoading) {
      loadMarkers(bounds);
    }
  }, [useLazyLoading, loadMarkers]);

  // Обработчик переключения режима загрузки
  const handleLoadingModeToggle = useCallback((useLazy: boolean) => {
    setUseLazyLoading(useLazy);
    if (useLazy && mapBounds) {
      // Переключаемся на ленивую загрузку - загружаем маркеры для текущей области
      loadMarkers(mapBounds);
    } else if (!useLazy) {
      // Переключаемся на полную загрузку - загружаем все маркеры
      const fetchAllMarkers = async () => {
        try {
          const fetched = await markerService.getAllMarkers();
          setAllMarkers(fetched);
        } catch (error) {
          }
      };
      fetchAllMarkers();
    }
  }, [mapBounds, loadMarkers]);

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
        allMarkers.filter(marker => (marker.title || '').toLowerCase().includes(q))
      );

      const [places, markers] = await Promise.all([placesPromise, markersPromise]);

      setGeocodingResults(places);
      setFilteredMarkersForSearch(markers);
      setIsSearchLoading(false);
    };

    performSearch();
  }, [debouncedSearchQuery, allMarkers]);

  const handlePlaceSelect = (place: Place) => {
    setFlyToCoordinates(place.coordinates);
    setSearchQuery('');
    setIsDropdownVisible(false);
  };

  const handleMarkerSelect = (marker: MarkerData) => {
    setFlyToCoordinates([marker.longitude, marker.latitude]);
    setSelectedMarkerIdForPopup(marker.id);
    setSearchQuery('');
    setIsDropdownVisible(false);
  };

  const handleApply = () => {
    setAppliedFilters(draftFilters);
    setAppliedMapSettings(draftMapSettings);
    
    // Если используем ленивую загрузку, перезагружаем маркеры с новыми фильтрами
    if (useLazyLoading && mapBounds) {
      reloadMarkers(mapBounds);
    }
  };

  const handleReset = () => {
    const defaultFilters = {
      categories: [],
      radiusOn: false,
      radius: 10,
      preset: null,
    };
    const defaultMapSettings = {
      mapType: 'light',
      showTraffic: false,
      showBikeLanes: false,
      showHints: true,
      themeColor: 'green',
    };
    setDraftFilters(defaultFilters);
    setDraftMapSettings(defaultMapSettings);
    setAppliedFilters(defaultFilters);
    setAppliedMapSettings(defaultMapSettings);
  };

  // УДАЛЕН handleMapClick - клик по карте больше НЕ создаёт метки напрямую!
  // Метки создаются только через кнопку + (режим добавления) и временную метку
  const handleMapClick = useCallback(async (coordinates: [number, number]) => {
    // Эта функция больше не используется, так как создание меток теперь происходит
    // только через режим добавления (кнопка + -> клик по карте -> клик по временной метке -> форма)
    // Удаляем эту логику, чтобы избежать случайного создания меток при клике по карте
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

  const removeFromFavorites = (id: string) => {
    setFavorites((prev: MarkerData[]) => prev.filter((m: MarkerData) => m.id !== id));
  };

  const favoritesCount = favorites && favorites.length ? favorites.length : 0;

  const handleLoadRoute = (route: any, mode?: 'map' | 'planner') => {
    if (!route || !route.points) return;
    
    // Получаем метки из точек маршрута с особыми стилями для маршрута
    const routeMarkers = route.points.map((point: any, index: number) => ({
      id: point.id || `route-point-${index}`,
      latitude: point.latitude,
      longitude: point.longitude,
      title: point.title || `Точка ${index + 1}`,
      description: point.description || '',
      category: point.category || 'other',
      rating: point.rating || 0,
      address: point.address || '',
      // Специальные поля для маршрутных меток
      isRouteMarker: true,
      routeOrder: index + 1,
      routeId: route.id
    }));
    
    // Проверяем качество меток маршрута
    const incompleteMarkers = routeMarkers.filter((marker: any) => 
      !marker.title || 
      marker.title.startsWith('Точка ') ||
      !marker.description ||
      !marker.address ||
      marker.category === 'other'
    );
    
    if (incompleteMarkers.length > 0) {
      const confirmFill = confirm(
        `В маршруте "${route.title}" найдено ${incompleteMarkers.length} меток с неполной информацией.\n\n` +
        `Хотите заполнить подробную информацию для меток маршрута?`
      );
      
      if (confirmFill) {
        // Переходим в режим редактирования меток маршрута
        setFavorites((prev: MarkerData[]) => {
          const filtered = prev.filter((m: MarkerData) => !m.id.startsWith('route-point-'));
          return [...filtered, ...routeMarkers];
        });
        setSelectedMarkerIds(routeMarkers.map((m: any) => m.id));
        
        // Показываем информацию о том, какие метки нужно дополнить
        alert(
          `✅ Маршрут загружен!\n\n` +
          `Неполные метки для дополнения:\n` +
          `${incompleteMarkers.map((m: any) => `• ${m.title}`).join('\n')}\n\n` +
          `Выберите метку и нажмите "Редактировать" для заполнения деталей.`
        );
        return;
      }
    }
    
    // Добавляем маршрутные метки на карту как избранные
    setFavorites((prev: MarkerData[]) => {
      const filtered = prev.filter((m: MarkerData) => !m.id.startsWith('route-point-'));
      return [...filtered, ...routeMarkers];
    });
    
    // Выбираем метки маршрута
    setSelectedMarkerIds(routeMarkers.map((m: any) => m.id));
    
    // Создаем пунктирную линию маршрута для отображения на карте
    // Leaflet ожидает [latitude, longitude], а не [longitude, latitude]
    const routePolyline = routeMarkers.map((marker: any) => [marker.latitude, marker.longitude]);
    
    // Сохраняем данные маршрута для отображения на карте
    setRouteData({
      id: route.id,
      title: route.title,
      polyline: routePolyline,
      markers: routeMarkers
    });
    
    // Показываем уведомление
    alert(`✅ Маршрут "${route.title}" загружен! ${routeMarkers.length} меток отображается на карте с пунктирной линией.`);
  };

  const handleBuildRoute = (ids: string[]) => {
    // Соблюдаем заданный порядок следования: по порядку ids
    const selectedMarkers = ids
      .map(id => favorites.find((m: { id: string; }) => m.id === id))
      .filter((m): m is MarkerData => Boolean(m));
    // Преобразуем в RoutePoint[] в этом же порядке
    const points: RoutePoint[] = selectedMarkers.map((m) => ({
      id: m.id,
      latitude: Number(m.latitude),
      longitude: Number(m.longitude),
      title: m.title,
      description: m.description,
    }));
    setRoutePoints?.(points);
    // Синхронизируем выбор чекбоксов через глобальный контекст
    try { setSelectedMarkerIds(Array.isArray(ids) ? ids : []); } catch {}
    setTimeout(() => {
      navigate('/planner');
    }, 150);
  };

  // Перенос выбранных меток в планировщик без немедленного построения маршрута
  const handleMoveToPlanner = (ids: string[]) => {
    const selectedMarkers = ids
      .map(id => favorites.find((m: { id: string; }) => m.id === id))
      .filter((m): m is MarkerData => Boolean(m));
    const points: RoutePoint[] = selectedMarkers.map((m) => ({
      id: m.id,
      latitude: Number(m.latitude),
      longitude: Number(m.longitude),
      title: m.title,
      description: m.description,
    }));
    setRoutePoints?.(points);
    // Пишем напрямую в контекст выбранные ID, без localStorage
    try { setSelectedMarkerIds(Array.isArray(ids) ? ids : []); } catch {}
    // Плавный переход в планировщик, не трогаем правую панель
    try { (setLeftContent as any)?.('planner'); } catch {}
    navigate('/planner');
  };

  // Отображение маршрута по чекбоксу из избранного (режим карты)
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const handleRouteToggleFromFavorites = async (route: any, checked: boolean) => {
    if (!route || !Array.isArray(route.points)) return;
    if (checked) {
      // Быстрая ветка: используем уже готовую логику загрузки маршрута на карту
      try {
        await handleLoadRoute(route, 'map');
        setRouteModalOpen(true);
        return;
      } catch {}

      // Готовим метки маршрута и отбрасываем ВСЕ некорректные координаты
      const preparedMarkers = route.points.map((point: any, index: number) => ({
        id: point.id || `route-point-${index}`,
        latitude: Number(point.latitude),
        longitude: Number(point.longitude),
        title: point.title || `Точка ${index + 1}`,
        description: point.description || '',
        category: point.category || 'other',
        isRouteMarker: true,
        routeOrder: index + 1,
        routeId: route.id
      }));
      const routeMarkers = preparedMarkers.filter((m: any) =>
        typeof m.latitude === 'number' && typeof m.longitude === 'number' &&
        !isNaN(m.latitude) && !isNaN(m.longitude) &&
        m.latitude >= -90 && m.latitude <= 90 &&
        m.longitude >= -180 && m.longitude <= 180
      );

      if (routeMarkers.length < 2) {
        alert('⚠️ В маршруте недостаточно корректных точек. Проверьте координаты.');
        return;
      }
      // Если маршрут уже имеет сохранённую полилинию (planner), используем её.
      let polyline: [number, number][] = Array.isArray(route.routePolyline) ? route.routePolyline : [];
      if (!polyline || polyline.length < 2) {
        // Иначе строим по координатам точек через ORS (или фолбэк — прямая)
        const orsPoints: [number, number][] = routeMarkers
          .filter((m: { latitude: number; longitude: number }) => !isNaN(m.latitude) && !isNaN(m.longitude))
          .map((m: { latitude: number; longitude: number }) => [m.longitude, m.latitude] as [number, number]);
        try {
          const built = await getRoutePolyline(orsPoints);
          polyline = built || [];
        } catch {
          // Фолбэк: соединяем отрезками точки (в формате [lat, lon])
          polyline = routeMarkers
            .filter((m: { latitude: number; longitude: number }) => !isNaN(m.latitude) && !isNaN(m.longitude))
            .map((m: { latitude: number; longitude: number }) => [m.latitude, m.longitude] as [number, number]);
        }
      }
      if (polyline.length < 2) {
        alert('⚠️ У маршрута недостаточно корректных точек для отображения на карте.');
      }
      setRouteData({ id: route.id, title: route.title, polyline, markers: routeMarkers });
      setRouteModalOpen(true);
    } else {
      // Скрываем маршрут
      setRouteData(null);
      setRouteModalOpen(false);
    }
  };

  // Функция для передачи данных метки в блог
  const handleAddMarkerToBlog = (marker: MarkerData) => {
    // Передаем данные метки в контекст
    setMarkerDataForBlog?.({
      id: marker.id,
      title: marker.title,
      description: marker.description,
      latitude: Number(marker.latitude),
      longitude: Number(marker.longitude),
      category: marker.category,
      address: marker.address,
      hashtags: marker.hashtags,
      photoUrls: marker.photo_urls
    });
    
    // Открываем двухоконный режим: карта слева, посты справа
    setLeftContent?.('map');
    setRightContent?.('posts');
  };

  // Функция для показа всех маркеров
  const handleShowAllMarkers = () => {
    // Больше не очищаем глобальный выбор здесь, это делается только в настройках карты
  };

  const [searchRadiusCenter, setSearchRadiusCenter] = useState<[number, number]>(center);

  // Оптимизация: мемоизация фильтрованных маркеров
  const filteredMarkers = useMemo(() => {
    // Выбираем источник маркеров в зависимости от режима загрузки
    let result = useLazyLoading && lazyMarkers.length > 0 ? lazyMarkers : allMarkers;
    
    // Добавляем выбранные метки из избранного, которых еще нет на карте
    const selectedFavorites = selectedMarkerIds
      .filter(id => !result.find(m => m.id === id))
      .map(id => favorites.find(m => m.id === id))
      .filter(Boolean) as MarkerData[];
    
    if (selectedFavorites.length > 0) {
      result = [...result, ...selectedFavorites];
    }

    // Фильтр по хэштегам
    if (selectedHashtags.length > 0) {
      if (filterLogic === 'AND') {
        result = result.filter(marker =>
          selectedHashtags.every(tag =>
            (marker.hashtags || []).some(markerTag => 
              (markerTag || '').toLowerCase().includes(tag.toLowerCase())
            )
          )
        );
      } else {
        result = result.filter(marker =>
          selectedHashtags.some(tag =>
            (marker.hashtags || []).some(markerTag => 
              (markerTag || '').toLowerCase().includes(tag.toLowerCase())
            )
          )
        );
      }
    }

    // Фильтр по поиску
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(marker =>
        (marker.title || '').toLowerCase().includes(q) ||
        (marker.description || '').toLowerCase().includes(q) ||
        (marker.hashtags || []).some(tag => (tag || '').toLowerCase().includes(q))
      );
    }

    // Фильтр по пресетам
    if (activePreset) {
      switch (activePreset) {
        case 'popular':
          result = result.sort((a, b) => (b.views_count || 0) - (a.views_count || 0));
          break;
        
        case 'new':
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          result = result.filter(marker => new Date(marker.created_at) > weekAgo);
          break;
        
        case 'nearby':
          // Фильтр "Рядом" - будет реализован с использованием геолокации пользователя
          // Пока оставляем все маркеры, фильтрация будет добавлена позже
          break;
        
        case 'interests':
          // Фильтр "По интересам" - будет реализован на основе предпочтений пользователя
          // Пока оставляем все маркеры, фильтрация будет добавлена позже
          break;
        
        default:
          break;
      }
    }

    // Фильтр по категориям - показываем все маркеры, если категории не выбраны
    if (appliedFilters.categories && appliedFilters.categories.length > 0) {
      result = result.filter(marker =>
        appliedFilters.categories.includes(marker.category)
      );
    }

    // Фильтр по радиусу
    if (appliedFilters.radiusOn) {
      result = result.filter(marker => {
        if (!searchRadiusCenter) return true;
        
        const distance = getDistanceFromLatLonInKm(
          searchRadiusCenter[0],
          searchRadiusCenter[1],
          marker.latitude,
          marker.longitude
        );
        
        return distance <= appliedFilters.radius;
      });
    }

    return result;
  }, [useLazyLoading, lazyMarkers, allMarkers, selectedHashtags, filterLogic, searchQuery, activePreset, appliedFilters, searchRadiusCenter, selectedMarkerIds, favorites]);

  return (
    <MirrorGradientContainer className="page-layout-container page-container map-mode">

      {/* Основная область контента */}
      <div className="page-main-area">
        <div className="page-content-wrapper">
          <div className="page-main-panel relative">
            {/* Основной контент карты */}
            <div className="h-full relative">
              <div className="map-content-container">
                {/* Заголовок контента карты */}
                <div className="map-content-header">
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center space-x-2">
                      <FaMap className="w-5 h-5 text-slate-400" />
                      <h1 className="text-lg font-semibold text-slate-800">Карта</h1>
                    </div>
                    
                    {/* Переключатель слоя запрещённых зон */}
                    <button
                      onClick={() => setShowZonesLayer(!showZonesLayer)}
                      className={`flex items-center space-x-2 px-3 py-1 rounded-full transition-colors ${
                        showZonesLayer 
                          ? 'bg-red-100 text-red-700 border border-red-200' 
                          : 'bg-gray-100 text-gray-600 border border-gray-200'
                      }`}
                      title={showZonesLayer ? 'Скрыть запрещённые зоны' : 'Показать запрещённые зоны'}
                    >
                      <span className="text-sm">🚫</span>
                      <span className="text-sm font-medium">
                        {showZonesLayer ? 'Зоны скрыты' : 'Запрещённые зоны'}
                      </span>
                    </button>
                  </div>
                  
                  {/* Поисковая строка - квадратная форма */}
                  <div className="map-search-container">
                    <input
                      type="text"
                      className="map-search-input"
                      placeholder="Поиск мест или меток..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      onFocus={() => { if(searchQuery.length > 0) setIsDropdownVisible(true); }}
                      onBlur={() => {
                        setTimeout(() => setIsDropdownVisible(false), 200);
                      }}
                      ref={inputRef}
                    />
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

                {/* Область карты */}
                <div className="map-area" style={{ position: 'relative' }}>
                  {/* Кнопки управления по бокам карты */}
                  <div 
                    className="page-side-buttons left"
                    style={{
                      '--left-button-size': '47px',
                      '--left-button-border-width': '2px',
                      '--left-button-border-color': '#8E9093',
                      '--left-button-bg': '#ffffff',
                    } as React.CSSProperties}
                  >
                    <button
                      className="page-side-button left"
                      style={{ marginTop: '-25px' }} 
                      onClick={() => {
                        setSettingsOpen(true);
                      }}
                      title="Настройки карты"
                    >
                      <FaCog className="text-gray-600" size={20} />
                    </button>
                  </div>

                  {/* Контейнер правых кнопок для карты: локальные переменные — влияет только на карту */}
                  <div
                    className="page-side-buttons right"
                    style={{
                      '--right-top': '49%',
                      '--right-translateY': '-50%',
                      '--right-offset': '17px',
                      '--right-gap': '15px',
                      '--right-button-size': '47px',
                      '--right-button-border-width': '2px',
                      '--right-button-border-color': '#8E9093',
                      '--right-button-bg': '#ffffff',
                    } as React.CSSProperties}
                  >
                    {/* здесь могут быть AddMarkerButton / FavoritesButton, если они есть в Map */}
                  </div>

                  {/* Кнопка "Избранное" теперь в компоненте Map */}

                  {/* Индикаторы загрузки */}
                  {locationLoading && (
                    <div className="absolute top-4 right-4 z-10 bg-white rounded-lg shadow-lg px-4 py-2 flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
                      <span className="text-sm text-gray-600">Определение местоположения...</span>
                    </div>
                  )}
                  
                  {useLazyLoading && lazyLoading && (
                    <div className="absolute top-4 right-4 z-10 bg-white rounded-lg shadow-lg px-4 py-2 flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <span className="text-sm text-gray-600">Загрузка маркеров...</span>
                    </div>
                  )}

                  {/* Информация о местоположении */}
                  {userLocation && !locationLoading && (
                    <div className="absolute top-4 left-4 z-10 bg-white rounded-lg shadow-lg px-4 py-2">
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">📍 {userLocation.city}</span>
                        {userLocation.region && <span className="text-gray-500">, {userLocation.region}</span>}
                      </div>
                      <div className="flex space-x-2 mt-1">
                        <button
                          onClick={refreshLocation}
                          className="text-xs text-blue-600 hover:text-blue-800"
                        >
                          Обновить
                        </button>
                        <button
                          onClick={() => {
                            // Сбрасываем предпочтительное местоположение и запрашиваем новое
                            clearLocation();
                            refreshLocation();
                          }}
                          className="text-xs text-gray-600 hover:text-gray-800"
                        >
                          Сменить город
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Сообщение об ошибке геолокации */}
                  {locationError && (
                    <div className="absolute top-4 left-4 z-10 bg-yellow-50 border border-yellow-200 rounded-lg shadow-lg px-4 py-2">
                      <div className="text-sm text-yellow-800">
                        {locationError}
                      </div>
                      <button
                        onClick={refreshLocation}
                        className="text-xs text-yellow-700 hover:text-yellow-900 mt-1"
                      >
                        Попробовать снова
                      </button>
                    </div>
                  )}

                  <MapComponent
                      center={center}
                      zoom={zoom}
                      radius={appliedFilters.radius}
                      markers={filteredMarkers}
                      onHashtagClickFromPopup={handleHashtagClickFromPopup}
                      flyToCoordinates={flyToCoordinates}
                      selectedMarkerIdForPopup={selectedMarkerIdForPopup}
                      setSelectedMarkerIdForPopup={setSelectedMarkerIdForPopup}
                      onAddToFavorites={addToFavorites}
                      onFavoritesClick={() => {
                        if (process.env.NODE_ENV === 'development') {
                        console.log('🔍 Favorites button clicked! Setting favoritesOpen to true');
                        }
                        setFavoritesOpen(true);
                      }}
                      favoritesCount={favoritesCount}
                      isFavorite={marker => {
                        const isFav = favorites.some((m: { id: string; }) => m.id === marker.id);
                        return isFav;
                      }}
                      mapSettings={appliedMapSettings}
                      zones={showZonesLayer ? zones : []}
                      filters={appliedFilters}
                      searchRadiusCenter={searchRadiusCenter}
                      onSearchRadiusCenterChange={setSearchRadiusCenter}
                      selectedMarkerIds={selectedMarkerIds}
                      onAddToBlog={handleAddMarkerToBlog}
                      onBoundsChange={handleMapBoundsChange}
                      routeData={routeData}
                    />
                </div>
              </div>

              {/* Левая выдвигающаяся панель с настройками */}
              <div 
                className={`page-slide-panel left ${settingsOpen ? 'open' : ''}`}
              >
                <div className="page-slide-panel-content">
                  <MapFilters
                    filters={draftFilters}
                    onFiltersChange={setDraftFilters}
                    mapSettings={draftMapSettings}
                    onMapSettingsChange={setDraftMapSettings}
                    onApply={handleApply}
                    onReset={handleReset}
                    onShowAllMarkers={handleShowAllMarkers}
                    onClose={() => setSettingsOpen(false)}
                    useLazyLoading={useLazyLoading}
                    onLoadingModeToggle={handleLoadingModeToggle}
                  />
                </div>
              </div>

                            {/* Правая выдвигающаяся панель с избранным */}
              <div 
                className={`page-slide-panel right ${favoritesOpen ? 'open' : ''}`}
              >
                <div className="page-slide-panel-content">

                  <FavoritesPanel
                    favorites={favorites}
                    routes={routes}
                    isVip={isVip}
                    onRemove={removeFromFavorites}
                    onClose={() => {
                      setFavoritesOpen(false);
                    }}
                    onMoveToPlanner={handleMoveToPlanner}
                    onBuildRoute={handleBuildRoute}
                    onLoadRoute={handleLoadRoute}
                    onRouteToggle={handleRouteToggleFromFavorites}
                    mode="map"
                    selectedMarkerIds={selectedMarkerIds}
                    onSelectedMarkersChange={setSelectedMarkerIds}
                    selectedRouteIds={[]}
                    onSelectedRouteIdsChange={() => {}}
                    isOpen={favoritesOpen}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MirrorGradientContainer>
  );
});

export default MapPage;
