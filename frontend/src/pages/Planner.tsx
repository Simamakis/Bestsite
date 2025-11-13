import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { MirrorGradientContainer, usePanelRegistration } from '../components/MirrorGradientProvider';
import { FaStar, FaRoute, FaHeart, FaCog } from 'react-icons/fa';
import FivePointStar from '../components/Map/FivePointStar';
import { getAllZones, checkRoute } from '../services/zoneService';
import PlannerAccordion from '../components/Planner/PlannerAccordion';
import FavoritesPanel from '../components/FavoritesPanel';
import RouteRebuildModal from '../components/Planner/RouteRebuildModal';
import RouteCategoryModal, { RouteCreationData } from '../components/Planner/RouteCategoryModal';
import RouteCategorySelector from '../components/Planner/RouteCategorySelector';
import CoordinateInput from '../components/Planner/CoordinateInput';

import { MarkerData } from '../types/marker';
import { RouteData } from '../types/route';
import { getRoutePolyline } from '../services/routingService';
import { createRoute, deleteRoute } from '../api/routes';
import { createMarker as apiCreateMarker } from '../services/markerService';
import apiClient from '../api/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { useRoutePlanner } from '../contexts/RoutePlannerContext';
import { mapFacade, MapConfig, MapMarker, Route } from '../services/mapFacade/index';
import { classifyPoint, generateTitleSuggestions, TitlePoint, requiresModeration } from '../services/routeTitleService';
import { RoutePoint as UnifiedRoutePoint, PointSource } from '../types/routeBuilder';
import { useLayoutState } from '../contexts/LayoutContext';
import { useRussiaRestrictions } from '../hooks/useRussiaRestrictions';
import { canCreateRoute } from '../services/zoneService';
import { FEATURES } from '../config/features';
import { RUSSIA_MAP_DEFAULT_CONFIG } from '../config/russia';
import { isWithinRussiaBounds } from '../utils/russiaBounds';
import '../styles/GlobalStyles.css';
import '../styles/PageLayout.css';
import '../styles/FireMarkers.css';

// Компонент карты через фасад
const FacadeMap = React.memo(({ 
  onMapReady, 
  onMapClick, 
  markers, 
  routes,
  provider
}: {
  onMapReady: () => void;
  onMapClick: (coordinates: [number, number]) => void;
  markers: MapMarker[];
  routes: Route[];
  provider: 'yandex' | 'leaflet' | 'mapsgl';
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef<boolean>(false);
  const lastMarkerCountRef = useRef<number>(0);
  const lastRouteCountRef = useRef<number>(0);
  
  // Инициализация карты ОДИН РАЗ на текущего провайдера
  useEffect(() => {
    // Проверяем, что элемент существует, но не блокируем инициализацию
    // Ждем, пока элемент появится в DOM
    const checkAndInit = async () => {
      let attempts = 0;
      const maxAttempts = 50; // 5 секунд максимум
      
      // Ждем, пока элемент появится в DOM
      while (!mapRef.current && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
      }
      
      if (!mapRef.current) {
        console.error('❌ Элемент карты не найден после ожидания');
        return;
      }
    
    // Очищаем предыдущую карту при смене провайдера
    if (initializedRef.current) {
      mapFacade.clear();
    }
    
    initializedRef.current = false;
    lastMarkerCountRef.current = 0;
    lastRouteCountRef.current = 0;
    
      try {
        const initialCenter: [number, number] = markers[0] && markers[0].lat !== undefined && markers[0].lon !== undefined 
          ? [markers[0].lat, markers[0].lon] 
          : [55.76, 37.64];
        const config: MapConfig = {
          provider,
          center: initialCenter,
          zoom: 10,
          markers: markers,
          routes: routes
        };
        console.log('🔧 Инициализируем карту с', markers.length, 'метками и', routes.length, 'маршрутами');
        await mapFacade.initializeMap(mapRef.current!, config);
        // Подписываемся на клики по настоящей карте через фасад
        mapFacade.onClick(onMapClick);
        // Не принуждаем центр к Москве — используем переданный центр
        initializedRef.current = true;
        onMapReady();
      } catch (e) {
        console.error('Ошибка инициализации фасада карт:', e);
      }
    };
    
    checkAndInit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider]); // Инициализируем только при смене провайдера

  // Переподписываем обработчик клика без переинициализации карты
  useEffect(() => {
    mapFacade.onClick(onMapClick);
  }, [onMapClick]);

  // Добавляем новые метки и маршруты без переинициализации
  useEffect(() => {
    if (!initializedRef.current) return;
    const start = lastMarkerCountRef.current || 0;
    console.log('🔧 Добавляем метки с индекса', start, 'до', markers.length);
    for (let i = start; i < markers.length; i++) {
      try { 
        mapFacade.addMarker(markers[i]);
        console.log('✅ Метка добавлена:', markers[i].title);
      } catch (e) {
        console.error('❌ Ошибка добавления метки:', e);
      }
    }
    lastMarkerCountRef.current = markers.length;
  }, [markers]);

  useEffect(() => {
    if (!initializedRef.current) return;
    const start = lastRouteCountRef.current || 0;
    console.log('🔧 Добавляем маршруты с индекса', start, 'до', routes.length);
    for (let i = start; i < routes.length; i++) {
      try { 
        mapFacade.drawRoute(routes[i]);
        console.log('✅ Маршрут добавлен');
      } catch (e) {
        console.error('❌ Ошибка добавления маршрута:', e);
      }
    }
    lastRouteCountRef.current = routes.length;
  }, [routes]);

  return (
    <div 
      ref={mapRef}
      style={{ width: '100%', height: '100%', minHeight: '500px' }}
    />
  );
});

// Стабильный заголовок
const StableHeader = React.memo(({ 
  showZonesLayer, 
  setShowZonesLayer
}: { 
  showZonesLayer: boolean; 
  setShowZonesLayer: (show: boolean) => void;
}) => {
  return (
    <div className="map-content-header">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center space-x-2">
          <FaRoute className="w-5 h-5 text-slate-400" />
          <h1 className="text-lg font-semibold text-slate-800">Планировщик маршрутов</h1>
        </div>
        
        <div className="flex items-center space-x-3 justify-center flex-1">
          
          {/* Переключатель слоя запрещённых зон */}
          <button
            onClick={() => setShowZonesLayer(!showZonesLayer)}
            className={`flex items-center space-x-2 px-3 py-1 rounded-full transition-colors ${
              showZonesLayer 
                ? 'bg-red-100 text-red-700 border border-red-200' 
                : 'bg-gray-100 text-gray-600 border border-gray-200'
            }`}
          >
            <FaCog className="w-4 h-4" />
            <span className="text-sm font-medium">
              {showZonesLayer ? 'Зоны скрыты' : 'Показать зоны'}
            </span>
          </button>
          </div>
      </div>
    </div>
  );
});

interface PlannerProps {
  selectedRouteId?: string;
  showOnlySelected?: boolean;
}

const Planner: React.FC<PlannerProps> = () => {
  const { registerPanel, unregisterPanel } = usePanelRegistration();
  const { user, token } = useAuth();
  const favorites = useFavorites();
  const routePlannerContext = useRoutePlanner();
  const { setLeftContent } = useLayoutState();
  
  // Состояние для фасада карт - только Яндекс!
  const currentMapProvider = 'yandex';
  const [facadeMarkers, setFacadeMarkers] = useState<MapMarker[]>([]);
  const [facadeRoutes, setFacadeRoutes] = useState<Route[]>([]);
  const [routeStats, setRouteStats] = useState<{ distanceText: string; durationText: string } | null>(null);
  const [routeGeometry, setRouteGeometry] = useState<Array<[number, number]>>([]);
  const [isMapReady, setIsMapReady] = useState(false);
  const [showZonesLayer, setShowZonesLayer] = useState(false);
  const handleFacadeMapReady = useCallback(() => setIsMapReady(true), []);
  // Подписка на метрики маршрута после готовности карты
  useEffect(() => {
    if (!isMapReady) return;
    mapFacade.onRouteStats?.((stats) => {
      setRouteStats({ distanceText: stats.distanceText, durationText: stats.durationText });
    });
    try {
      (mapFacade as any).onRouteGeometry?.((coords: Array<[number, number]>) => {
        console.log('📍 Planner: Получена геометрия маршрута, точек:', coords?.length || 0);
        if (coords && Array.isArray(coords) && coords.length > 1) {
          setRouteGeometry(coords);
          console.log('✅ Planner: Геометрия маршрута сохранена в состояние');
      } else {
          console.warn('⚠️ Planner: Пустая или невалидная геометрия маршрута');
          setRouteGeometry([]);
        }
      });
    } catch (err) {
      console.error('❌ Ошибка подписки на геометрию маршрута:', err);
    }
  }, [isMapReady]);
  
  // Хук для российских ограничений
  const russiaRestrictions = useRussiaRestrictions();
  
  // Состояния выбора для панели избранного
  const [selectedMarkerIds, setSelectedMarkerIds] = useState<string[]>([]);
  const [selectedRouteIds, setSelectedRouteIds] = useState<string[]>([]);

  // Нормализация избранного как на странице карты (для корректного FavoritesPanel)
  const favoritePlacesRaw = (favorites as any)?.favoritePlaces || [];
  const normalizedFavorites: MarkerData[] = useMemo(() => (
    favoritePlacesRaw.map((place: any) => ({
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
    }))
  ), [favoritePlacesRaw]);

  const favoriteRoutesRaw = (favorites as any)?.favoriteRoutes || [];
  const normalizedRoutes: RouteData[] = useMemo(() => (
    favoriteRoutesRaw.map((route: any) => ({
    id: route.id,
    title: route.title,
    description: '',
      points: route.points || [],
    waypoints: [],
      createdAt: route.addedAt ? route.addedAt.toISOString?.() : new Date().toISOString(),
      updatedAt: route.addedAt ? route.addedAt.toISOString?.() : new Date().toISOString()
    } as RouteData))
  ), [favoriteRoutesRaw]);

  // Состояние для выдвигающихся панелей
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [favoritesTab] = useState<'places' | 'routes'>('places');
  
  // Состояния для модальных окон
  const [showCoordinateInput, setShowCoordinateInput] = useState(false);
  const [showSearchForm, setShowSearchForm] = useState(false);
  const [showTitleModal, setShowTitleModal] = useState(false);
  const [titleSuggestions, setTitleSuggestions] = useState<string[]>([]);
  const [routeTitleInput, setRouteTitleInput] = useState<string>('');
  const [isCustomTitle, setIsCustomTitle] = useState<boolean>(false);
  const [useForBlogs, setUseForBlogs] = useState<boolean>(false);
  const [useForPosts, setUseForPosts] = useState<boolean>(false);
  const [useForEvents, setUseForEvents] = useState<boolean>(false);
  
  // Регистрируем панели при монтировании компонента
  useEffect(() => {
    registerPanel();
    return () => unregisterPanel();
  }, [registerPanel, unregisterPanel]);

  // Отладочная информация
  useEffect(() => {
    console.log('🔧 Favorites context:', favorites);
    console.log('🔧 Favorite places:', (favorites as any)?.favoritePlaces);
    console.log('🔧 Facade markers:', facadeMarkers);
    console.log('🔧 Facade routes:', facadeRoutes);
  }, [favorites, facadeMarkers, facadeRoutes]);

  // СИНХРОНИЗАЦИЯ СОСТОЯНИЙ
  useEffect(() => {
    // Автоматически строим маршрут при добавлении 2+ меток
    if (facadeMarkers.length >= 2) {
      const routePoints: [number, number][] = facadeMarkers
        .filter(m => m.lat !== undefined && m.lon !== undefined)
        .map(m => [m.lat!, m.lon!]);
      const route: Route = {
        id: `auto-route-${Date.now()}`,
        points: routePoints,
        color: '#10B981'
      };
      
      setFacadeRoutes(prev => {
        // Удаляем старые автоматические маршруты
        const filtered = prev.filter(r => !r.id?.startsWith('auto-route-'));
        return [...filtered, route];
      });
    }
  }, [facadeMarkers]);

  // Очистка при смене провайдера - убрано, так как только Яндекс

  // Стабильный обработчик клика по карте (без зависимости от состояния)
  const handleMapClick = useCallback((coordinates: [number, number]) => {
    console.log('🔧 Клик по карте через фасад:', coordinates);
    setFacadeMarkers(prev => {
      const nextIndex = prev.length + 1;
      const newMarker: MapMarker = {
        id: `marker-${Date.now()}`,
        lat: coordinates[0],
        lon: coordinates[1],
        title: `Точка ${nextIndex}`,
        type: 'other'
      };
      // Добавляем на карту сразу, не дожидаясь рендера
      try { mapFacade.addMarker(newMarker); } catch {}
      return [...prev, newMarker];
    });
  }, []);

  // НОВЫЕ ФУНКЦИИ ДЛЯ МАРШРУТОВ
  // Ключ для принудительной переинициализации карты при удалении маршрутов
  const [mapResetKey, setMapResetKey] = useState(0);

  const extractRoutePoints = useCallback((route: any): [number, number][] => {
    try {
      // 1) route.points как массив объектов с latitude/longitude или [lat, lon]
      let pts: any[] = [];
      if (Array.isArray(route?.points) && route.points.length > 0) {
        pts = route.points;
      } else if (route?.route_data) {
        const rdRaw: any = route.route_data;
        const rd = typeof rdRaw === 'string' ? (JSON.parse(rdRaw) || {}) : (rdRaw || {});
        if (Array.isArray(rd.points)) pts = rd.points;
      }

      // Попытка гидратации из waypoints через избранные места
      if ((!Array.isArray(pts) || pts.length === 0) && Array.isArray(route?.waypoints) && route.waypoints.length > 0) {
        const markersById = new Map(((favorites as any)?.favoritePlaces || []).map((m: any) => [m.id, m]));
        pts = route.waypoints
          .map((wp: any) => markersById.get(wp.marker_id))
          .filter(Boolean)
          .map((m: any) => ({ latitude: m.latitude ?? m.coordinates?.[0], longitude: m.longitude ?? m.coordinates?.[1] }));
      }

      // Нормализация к [lat, lon]
      const result: [number, number][] = (pts || [])
        .map((p: any) => {
          if (Array.isArray(p) && p.length >= 2) {
            return [Number(p[0]), Number(p[1])] as [number, number];
          }
          const a = Number(p?.latitude ?? p?.lat);
          const b = Number(p?.longitude ?? p?.lon ?? p?.lng);
          if (Number.isFinite(a) && Number.isFinite(b)) return [a, b] as [number, number];
          return null;
        })
        .filter(Boolean) as [number, number][];
      return result;
    } catch { return []; }
  }, [favorites]);

  const handleRouteToggle = useCallback((routeData: any, checked: boolean) => {
    const rid = String(routeData?.id || '');
    console.log('🔧 Переключаем маршрут:', { rid, checked });
    if (!rid) return;

    setSelectedRouteIds(prev => {
      const next = new Set(prev);
      if (checked) next.add(rid); else next.delete(rid);
      return Array.from(next);
    });

    if (checked) {
      // Если маршрута нет в избранном пользователя – добавим (для ЛК)
      try {
        const fr = (favorites as any)?.favoriteRoutes || [];
        const exists = fr.some((r: any) => String(r.id) === rid);
        if (!exists) {
          const pointsForFav = extractRoutePoints(routeData).map((p, idx) => ({ id: `pt-${idx}`, latitude: p[0], longitude: p[1] }));
          (favorites as any)?.addFavoriteRoute?.({
            id: rid,
            title: routeData.title || 'Без названия',
            distance: 0,
            duration: 0,
            rating: 0,
            isOriginal: true,
            tags: Array.isArray(routeData.tags) ? routeData.tags : [],
            description: routeData.description || '',
            visibility: 'private',
            usageCount: 0,
            relatedContent: {},
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            points: pointsForFav,
            categories: { personal: true, blog: false, post: false, event: false }
          });
        }
      } catch {}

      const points = extractRoutePoints(routeData);
      if (points.length < 2) {
        alert('❌ У маршрута недостаточно точек для отображения');
        return;
      }
      const r: Route = { id: `fav-route-${rid}`, points, color: '#8B5CF6' };
      setFacadeRoutes(prev => [...prev, r]);
      try { mapFacade.drawRoute(r); } catch {}
    } else {
      // Удаляем из состояния и принудительно перерисовываем карту
      setFacadeRoutes(prev => prev.filter(r => r.id !== `fav-route-${rid}`));
      try {
        mapFacade.clear();
      } catch {}
      // Принудительный ре-инициализатор для FacadeMap
      setMapResetKey(k => k + 1);
    }
  }, [extractRoutePoints]);

  const handleBuildRouteFromFavorites = useCallback((markerIds: string[]) => {
    console.log('🔧 Строим маршрут из избранного:', markerIds);
    
    const selectedMarkers = markerIds
      .map(id => (favorites as any)?.favoritePlaces?.find((m: any) => m.id === id))
      .filter((m): m is MarkerData => Boolean(m));
    
    if (selectedMarkers.length < 2) {
      alert('❌ Для построения маршрута нужно минимум 2 точки');
      return;
    }
    
    // Строим маршрут через фасад
    const routePoints: [number, number][] = selectedMarkers.map(m => [Number(m.latitude), Number(m.longitude)]);
    const route: Route = {
      id: `route-${Date.now()}`,
      points: routePoints,
      color: '#3B82F6'
    };
    
    setFacadeRoutes(prev => [...prev, route]);
    mapFacade.drawRoute(route);
    
    alert(`✅ Маршрут построен из ${selectedMarkers.length} точек!`);
  }, [favorites]);

  const handleClearAllClickMarkers = useCallback(() => {
    console.log('🔧 Очищаем все метки');
    setFacadeMarkers([]);
    setFacadeRoutes([]);
    mapFacade.clear();
    alert('✅ Карта очищена');
  }, []);

  const handleFinalSaveRoute = useCallback(async (routeData: RouteCreationData) => {
    console.log('🔧 Сохраняем маршрут:', routeData);
    
    if (!user || !token) {
      alert('❌ Необходимо войти в систему');
      return;
    }

    try {
      // Обеспечиваем валидные marker_id: создаем отсутствующие маркеры на бэке
      const isUuid = (s: string | undefined) => !!s && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
      let ensuredMarkerIds: string[] = [];
      let markerCreationFailed = false;
      for (let i = 0; i < facadeMarkers.length; i++) {
        const m = facadeMarkers[i];
        if (isUuid(m.id)) {
          ensuredMarkerIds.push(m.id as string);
        } else {
          try {
            const created = await apiCreateMarker({
              title: m.title || `Точка ${i + 1}`,
              latitude: m.lat ?? 0,
              longitude: m.lon ?? 0,
              category: 'route',
              address: undefined,
              hashtags: []
            });
            ensuredMarkerIds.push(created.id);
          } catch (e: any) {
            console.warn('⚠️ Не удалось создать маркер, продолжим без waypoints:', e?.response?.data || e?.message);
            markerCreationFailed = true;
            break;
          }
        }
      }

      // Всегда стараемся сохранить геометрию маршрута по дорогам.
      // Если провайдер не отдал детальную геометрию (routeGeometry пуст),
      // перестраиваем через ORS по текущим точкам как надёжный фолбэк.
      let geometryToSave: Array<[number, number]> | undefined = (routeGeometry && routeGeometry.length > 1)
        ? routeGeometry
        : undefined;
      try {
        if (!geometryToSave) {
          const pts: Array<[number, number]> = facadeMarkers
            .filter(m => m.lat !== undefined && m.lon !== undefined)
            .map(m => [m.lat!, m.lon!]);
          if (Array.isArray(pts) && pts.length >= 2) {
            const { getRoutePolyline } = await import('../services/routingService');
            const snapped = await getRoutePolyline(pts, 'driving-car');
            if (Array.isArray(snapped) && snapped.length > 1) geometryToSave = snapped as Array<[number, number]>;
          }
        }
      } catch {}

      // Минимальный payload для совместимости с бэком
      const payload: any = {
        title: routeData.title,
        route_data: {
          points: facadeMarkers
            .filter(m => m.lat !== undefined && m.lon !== undefined)
            .map(m => [m.lat!, m.lon!])
        , geometry: geometryToSave
        },
        tags: Array.isArray((routeData as any).tags) ? (routeData as any).tags : [],
        waypoints: markerCreationFailed ? [] : ensuredMarkerIds.map((mid, index) => ({
          marker_id: mid,
          order_index: index
        }))
      };
      console.log('📦 Payload /routes (minimal):', payload);
      const newRoute = await createRoute(payload, token);
      
      alert('✅ Маршрут сохранен!');
      console.log('Сохраненный маршрут:', newRoute);

      // Добавляем в избранное для отображения в ЛК и назначения ролей
      try {
        const tagsFromToggles: string[] = [
          ...(useForBlogs ? ['blog'] : []),
          ...(useForPosts ? ['post'] : []),
          ...(useForEvents ? ['event'] : [])
        ];
        const pointsForFav = (payload.route_data?.points || []).map((p: any, idx: number) => ({ id: `pt-${idx}`, latitude: Number(p[0]), longitude: Number(p[1]) }));
        (favorites as any)?.addFavoriteRoute?.({
          id: newRoute.id,
          title: newRoute.title || payload.title,
          distance: 0,
          duration: 0,
          rating: 0,
          isOriginal: true,
          tags: Array.isArray(newRoute.tags) ? newRoute.tags : tagsFromToggles,
          description: newRoute.description || payload.description || '',
          visibility: 'private',
          usageCount: 0,
          relatedContent: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          points: pointsForFav,
          categories: {
            personal: true,
            blog: tagsFromToggles.includes('blog'),
            post: tagsFromToggles.includes('post'),
            event: tagsFromToggles.includes('event')
          }
        });
      } catch {}
    } catch (error: any) {
      const serverMsg = error?.response?.data?.message || error?.response?.data?.error || error?.message;
      console.error('❌ Ошибка сохранения маршрута:', serverMsg, error?.response?.data);
      alert(`❌ Ошибка сохранения маршрута: ${serverMsg || 'Server error'}`);
    }
  }, [user, token, facadeMarkers, routeStats]);

  // Подготовка названий и показ модалки
  const openTitleModalAndSuggest = useCallback(() => {
    try {
      const favoriteIds: Set<string> = new Set<string>(
        (((favorites as any)?.favoritePlaces || []) as any[]).map((p: any) => String(p.id))
      );
      const points: TitlePoint[] = facadeMarkers
        .filter(m => m.lat !== undefined && m.lon !== undefined)
        .map(m => ({
        id: m.id,
        name: m.title,
          coordinates: [m.lat!, m.lon!],
        type: classifyPoint(m.title, m.id, favoriteIds)
      }));
      const suggestions = generateTitleSuggestions(points).slice(0, 5);
      setTitleSuggestions(suggestions);
      setRouteTitleInput(suggestions[0] || `Маршрут ${new Date().toLocaleDateString()}`);
      setIsCustomTitle(false);
      setShowTitleModal(true);
    } catch (e) {
      console.error('❌ Не удалось подготовить варианты названий', e);
      setTitleSuggestions([]);
      setRouteTitleInput(`Маршрут ${new Date().toLocaleDateString()}`);
      setIsCustomTitle(false);
      setShowTitleModal(true);
    }
  }, [facadeMarkers, favorites]);

  // Функция удаления маркера через фасад
  const handleRemoveMarker = (markerId: string) => {
    console.log('🔧 Удаляем маркер через фасад:', markerId);
    try { if (markerId) mapFacade.removeMarker(markerId); } catch {}
    setFacadeMarkers(prev => prev.filter(m => m.id !== markerId));
  };

  const handleMoveToPlanner = (ids: string[]) => {
    console.log('🔧 Переносим метки из избранного:', ids);
    
    // Получаем метки из избранного
    const favoritePlaces = (favorites as any)?.favoritePlaces || [];
    const selectedMarkers = ids
      .map(id => favoritePlaces.find((m: any) => m.id === id))
      .filter((m): m is MarkerData => Boolean(m));
    
    console.log('🔧 Найденные метки:', selectedMarkers);
    
    if (selectedMarkers.length === 0) {
      alert('❌ Не найдено меток для переноса');
          return;
        }

    // Добавляем метки, корректируя возможную путаницу lat/lon по границам РФ
    selectedMarkers.forEach(marker => {
      let lat = Number(marker.latitude);
      let lon = Number(marker.longitude);

      if (isNaN(lat) || isNaN(lon)) {
        console.error('❌ Неверные координаты для метки:', marker);
        return;
      }

      // Если пара (lat, lon) вне РФ, а (lon, lat) внутри РФ — считаем, что была путаница местами
      if (!isWithinRussiaBounds(lat, lon) && isWithinRussiaBounds(lon, lat)) {
        console.warn('↔️ Обнаружена перепутанная пара координат, меняем местами:', { before: [lat, lon], after: [lon, lat] });
        const tmp = lat; lat = lon; lon = tmp;
      }

      const facadeMarker: MapMarker = {
        id: marker.id,
        lat,
        lon,
               title: marker.title,
        type: 'other'
      };

      console.log('🔧 Добавляем метку из избранного (через состояние):', facadeMarker);
      setFacadeMarkers(prev => [...prev, facadeMarker]);
      // Не добавляем напрямую в mapFacade, чтобы избежать двойного добавления; отрисует FacadeMap по изменению props
    });
    
    // Если есть 2+ метки, строим маршрут
    if (selectedMarkers.length >= 2) {
      const routePoints: [number, number][] = selectedMarkers.map(m => [Number(m.latitude), Number(m.longitude)]);
      const route: Route = {
        id: `route-${Date.now()}`,
        points: routePoints,
        color: '#3B82F6'
      };
      
      console.log('🔧 Строим маршрут:', route);
      setFacadeRoutes(prev => [...prev, route]);
      // Рендер маршрута выполнит FacadeMap по props
    }
    
    // Открываем настройки и показываем добавленные точки
    setSettingsOpen(true);
    alert(`✅ ${selectedMarkers.length} меток добавлено в маршрут`);
  };

  // ОБРАБОТЧИКИ ДЛЯ ИЗБРАННОГО
  const handleFavoriteToggle = useCallback((markerId: string) => {
    console.log('🔧 Переключаем избранное:', markerId);
    // TODO: Реализовать переключение избранного
  }, []);

  const handleLoadRoute = useCallback((routeId: string) => {
    console.log('🔧 Загружаем маршрут:', routeId);
    // TODO: Реализовать загрузку маршрута из избранного
  }, []);

  // ОБРАБОТЧИКИ ДЛЯ МОДАЛЬНЫХ ОКОН
  const handleCoordinateSubmit = useCallback((lat: number, lon: number) => {
    console.log('🔧 Добавляем точку по координатам:', { lat, lon });
    
    const newMarker: MapMarker = {
      id: `marker-${Date.now()}`,
      lat,
      lon,
      title: `Точка ${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      type: 'other'
    };
    
    setFacadeMarkers(prev => [...prev, newMarker]);
    mapFacade.addMarker(newMarker);
    setShowCoordinateInput(false);
  }, []);

  const handleSearchSubmit = useCallback((address: string, coordinates: [number, number]) => {
    console.log('🔧 Добавляем точку по адресу:', { address, coordinates });
    const newMarker: MapMarker = {
      id: `marker-${Date.now()}`,
      lat: coordinates[0],
      lon: coordinates[1],
      title: address,
      type: 'other'
    };
    setFacadeMarkers(prev => [...prev, newMarker]);
    try { mapFacade.addMarker(newMarker); } catch {}
    setShowSearchForm(false);
  }, []);

  // Перестановка точек маршрута из списка в настройках
  const handleReorderPoints = useCallback((newOrder: string[]) => {
    let reorderedLocal: MapMarker[] = [];
    setFacadeMarkers(prev => {
      const byId = new Map(prev.map(m => [m.id, m]));
      const reordered = newOrder.map(id => byId.get(id)).filter(Boolean) as MapMarker[];
      // добавим отсутствующие (если вдруг есть временные метки вне списка)
      prev.forEach(m => { if (m.id && !newOrder.includes(m.id)) reordered.push(m); });
      reorderedLocal = reordered;
      return reordered;
    });
    // Перестраиваем авто-маршрут согласно новому порядку
    setTimeout(() => {
      if (reorderedLocal.length >= 2) {
        const route: Route = {
          id: `auto-route-${Date.now()}`,
          points: reorderedLocal
            .filter(m => m.lat !== undefined && m.lon !== undefined)
            .map(m => [m.lat!, m.lon!]),
          color: '#10B981'
        };
        setFacadeRoutes(prev => {
          const filtered = prev.filter(r => !r.id?.startsWith('auto-route-'));
          return [...filtered, route];
        });
        try { mapFacade.drawRoute(route); } catch {}
      }
    }, 0);
  }, []);

  return (
    <>
    <MirrorGradientContainer className="page-layout-container page-container planner-mode">
      <div className="page-main-area">
        <div className="page-content-wrapper">
          <div className="page-main-panel relative">
            {/* Кнопки управления по бокам */}
            <div 
              className="page-side-buttons left"
              style={{
                '--left-button-size': '47px',
                '--left-button-border-width': '2px',
                '--left-button-border-color': '#8E9093',
                '--left-button-bg': '#ffffff',
                // ВЫРАВНИВАНИЕ ПО ВЕРТИКАЛИ И РАЗДВИГАНИЕ
    top: '55%',            // поднимите/опустите блок целиком (например, '45%' / '55%')
    transform: 'translateY(-50%)',
    gap: '14px'            // расстояние между двумя левыми кнопками
              } as React.CSSProperties}
            >
              {/* Настройки карты (вверху) */}
              <button
                className="page-side-button left"
                onClick={() => setSettingsOpen(true)}
                title="Настройки карты"
              >
                <FaCog className="text-gray-600" size={20} />
              </button>

            </div>
            
            {/* Правая группа кнопок с настраиваемыми переменными для страницы Planner */}
            <div
              className="page-side-buttons right"
              style={{
                '--right-top': '57%',
                '--right-translateY': '-50%',
                '--right-offset': '17px',
                '--right-gap': '15px',
                '--right-button-size': '47px',
                '--right-button-border-width': '2px',
                '--right-button-border-color': '#8E9093',
                '--right-button-bg': '#ffffff',
              } as React.CSSProperties}
            >
              <button
                className="page-side-button right"
                onClick={() => setFavoritesOpen(true)}
                title="Избранное"
              >
                <FivePointStar color="#EE8E1D" size={20} />
                {(favorites as any)?.favoritePlaces?.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-yellow-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center">
                    {(favorites as any)?.favoritePlaces?.length}
                  </span>
                )}
              </button>

              {/* Кнопка "Порядок следования" убрана - функциональность перенесена в настройки маршрута */}
            </div>

            {/* Основной контент */}
            <div className="h-full relative flex flex-col">
              <div className="map-content-container flex-1 flex flex-col min-h-0">
              {/* Заголовок контента */}
              <StableHeader 
                showZonesLayer={showZonesLayer} 
                setShowZonesLayer={setShowZonesLayer}
              />
              
              {/* Область карты */}
                <div className="map-area flex-1 min-h-0">
                  <div className="full-height-content relative w-full h-full">
                    {/* Индикатор загрузки карты */}
                    {!isMapReady && (
                      <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-10">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                          <p className="text-gray-600">Загрузка карты...</p>
                        </div>
                      </div>
                    )}
                    
                  {/* Карта через фасад */}
                  <FacadeMap 
                    key={mapResetKey}
                    onMapReady={handleFacadeMapReady}
                    onMapClick={handleMapClick}
                    markers={facadeMarkers}
                    routes={facadeRoutes}
                    provider={currentMapProvider}
                  />
                  {routeStats && (
                    <div
                      className="pointer-events-none"
                      style={{
                        position: 'absolute', top: 12, right: 12, background: 'rgba(255,255,255,0.85)',
                        padding: '6px 10px', borderRadius: 8, boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                        fontSize: 14, color: '#111827'
                      }}
                    >
                      {`${routeStats.distanceText} • ${routeStats.durationText}`}
                    </div>
                  )}
                  </div>
                </div>
              </div>
            </div>

            {/* Левая выдвигающаяся панель с настройками */}
            <div 
              className={`page-slide-panel left ${settingsOpen ? 'open' : ''}`}
            >
              <div className="page-slide-panel-content">
                {/* Аккордеон настроек - растянутый на всю панель */}
                <div className="w-full h-full flex flex-col">
                  <PlannerAccordion
                    onBuildRoute={(points) => {
                      if (points && points.length > 0) {
                        points.forEach(point => {
                          if (point.address && point.coordinates) {
                            handleSearchSubmit(point.address, point.coordinates);
                          }
                        });
                      }
                    }}
                    onSettingsChange={() => {}}
                    onClose={() => setSettingsOpen(false)}
                    
                    activePoints={facadeMarkers
                      .filter(m => m.lat !== undefined && m.lon !== undefined)
                      .map((m, index) => ({
                      id: m.id || `marker-${index}`,
                      title: m.title || '',
                        coordinates: [m.lat!, m.lon!],
                      source: 'click' as PointSource,
                      order: index,
                      isActive: true
                    }))}
                    onRemovePoint={(id) => handleRemoveMarker(id)}
                    onTogglePoint={(id) => handleFavoriteToggle(id)}
                    onReorderPoints={handleReorderPoints}
                    onAddCoordinatePoint={() => setShowCoordinateInput(true)}
                    onAddSearchPoint={() => setShowSearchForm(true)}
                    onAddSearchPointFromForm={handleSearchSubmit}
                    onAddFavoritePoint={() => setFavoritesOpen(true)}
                    onBuildRouteFromPoints={() => {}}
                    canBuildRoute={facadeMarkers.length >= 2}
                    isBuilding={false}
                    showSearchForm={showSearchForm}
                    onSearchFormClose={() => setShowSearchForm(false)}
                    routeStats={{
                      distance: 0,
                      duration: 0,
                      totalPoints: facadeMarkers.length,
                      estimatedDistance: 0,
                      estimatedDuration: 0,
                      canBuildRoute: facadeMarkers.length >= 2
                    }}
                  />
                  
                  {/* Метки теперь отображаются в PlannerAccordion в секции "Метки маршрута" */}
                </div>
              </div>
            </div>

            {/* Правая выдвигающаяся панель с избранным */}
            <div 
              className={`page-slide-panel right ${favoritesOpen ? 'open' : ''}`}
            >
              <div className="page-slide-panel-content">
                  <FavoritesPanel
                    favorites={normalizedFavorites}
                    routes={normalizedRoutes}
                    isVip={false}
                    onRemove={(id) => {
                      console.log('🔧 Удаляем из избранного:', id);
                      (favorites as any)?.removeFavoritePlace?.(id);
                    }}
                    onClose={() => setFavoritesOpen(false)}
                    onBuildRoute={(ids: string[]) => handleBuildRouteFromFavorites(ids && ids.length ? ids : selectedMarkerIds)}
                    onMoveToPlanner={(ids: string[]) => handleMoveToPlanner(ids && ids.length ? ids : selectedMarkerIds)}
                    onMoveToMap={() => {}}
                    onLoadRoute={(route) => handleLoadRoute(route.id)}
                    onRouteToggle={(route, checked) => handleRouteToggle(route, checked)}
                    mode="map"
                    initialTab={favoritesTab}
                    selectedMarkerIds={selectedMarkerIds}
                    onSelectedMarkersChange={setSelectedMarkerIds}
                    selectedRouteIds={selectedRouteIds}
                    onSelectedRouteIdsChange={setSelectedRouteIds}
                  isOpen={favoritesOpen}
                  />
              </div>
            </div>

            {/* Кнопки управления - центр снизу */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-3">
        <button
          onClick={handleClearAllClickMarkers}
                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
              >
                Очистить карту
        </button>
              {facadeMarkers.length >= 2 && (
        <button
          onClick={() => openTitleModalAndSuggest()}
                  className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                  Сохранить маршрут
        </button>
      )}
    </div>

            {/* Модальные окна */}
            {showCoordinateInput && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg w-96">
                  <h3 className="text-lg font-semibold mb-4">Ввод координат</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Широта</label>
                      <input
                        type="number"
                        step="0.000001"
                        placeholder="55.751244"
                        className="w-full p-2 border rounded"
                        id="lat-input"
                      />
        </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Долгота</label>
                      <input
                        type="number"
                        step="0.000001"
                        placeholder="37.618423"
                        className="w-full p-2 border rounded"
                        id="lon-input"
                      />
      </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowCoordinateInput(false)}
                        className="px-4 py-2 bg-gray-300 rounded"
                      >
                        Отмена
                      </button>
        <button
          onClick={() => {
                          const lat = parseFloat((document.getElementById('lat-input') as HTMLInputElement)?.value || '0');
                          const lon = parseFloat((document.getElementById('lon-input') as HTMLInputElement)?.value || '0');
                          if (lat && lon) {
                            handleCoordinateSubmit(lat, lon);
                          }
                        }}
                        className="px-4 py-2 bg-blue-500 text-white rounded"
                      >
                        Добавить
        </button>
    </div>
                  </div>
        </div>
      </div>
    )}

            {showSearchForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg w-96">
                  <h3 className="text-lg font-semibold mb-4">Поиск адреса</h3>
                  <input
                    type="text"
                    placeholder="Введите адрес..."
                    className="w-full p-2 border rounded mb-4"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        const address = (e.target as HTMLInputElement).value;
                        if (address) {
                          // Упрощенный поиск - используем координаты Москвы
                          handleSearchSubmit(address, [55.751244, 37.618423]);
                        }
                      }
                    }}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowSearchForm(false)}
                      className="px-4 py-2 bg-gray-300 rounded"
                    >
                      Отмена
      </button>
                  </div>
                </div>
              </div>
            )}

            {showTitleModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg w-[480px] max-w-[92vw]">
                  <h3 className="text-lg font-semibold mb-3">Название маршрута</h3>
                  <p className="text-sm text-gray-600 mb-3">Выберите предложенный вариант или введите свой.</p>
                  {titleSuggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {titleSuggestions.map((s, idx) => (
                        <button
                          key={idx}
                          onClick={() => { setRouteTitleInput(s); setIsCustomTitle(false); }}
                          className={`px-2 py-1 rounded border ${routeTitleInput === s && !isCustomTitle ? 'bg-blue-50 border-blue-400 text-blue-700' : 'bg-gray-50 border-gray-200 text-gray-700'}`}
                        >
                          {s}
                        </button>
                      ))}
        </div>
      )}
                  <input
                    type="text"
                    value={routeTitleInput}
                    onChange={(e) => { setRouteTitleInput(e.target.value); setIsCustomTitle(true); }}
                    className="w-full p-2 border rounded mb-4"
                    placeholder={`Маршрут ${new Date().toLocaleDateString()}`}
                  />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setShowTitleModal(false)} className="px-3 py-2 bg-gray-200 rounded">Отмена</button>
      <button
        onClick={() => {
                        const favoriteIds: Set<string> = new Set<string>(
                          (((favorites as any)?.favoritePlaces || []) as any[]).map((p: any) => String(p.id))
                        );
                        const points: TitlePoint[] = facadeMarkers
                          .filter(m => m.lat !== undefined && m.lon !== undefined)
                          .map(m => ({
                          id: m.id,
                          name: m.title,
                            coordinates: [m.lat!, m.lon!],
                          type: classifyPoint(m.title, m.id, favoriteIds)
                        }));
                        const needModeration = requiresModeration(routeTitleInput, isCustomTitle, points);
                        const selectedTags: string[] = [
                          ...(useForBlogs ? ['blog'] : []),
                          ...(useForPosts ? ['post'] : []),
                          ...(useForEvents ? ['event'] : [])
                        ];
                        const payload: RouteCreationData = {
                          title: routeTitleInput,
                          description: needModeration ? 'Черновик: требуется модерация названия' : '',
                          category: 'other',
                          purpose: 'personal',
                          tags: selectedTags,
                          visibility: 'private',
                          isTemplate: false
                        };
                        setShowTitleModal(false);
                        handleFinalSaveRoute(payload);
                      }}
                      className="px-3 py-2 bg-green-600 text-white rounded"
                    >
                      Сохранить
      </button>
                  </div>
                  <div className="mt-3 text-sm text-gray-600">
                    <p className="mb-2">Подсказка: выберите готовый вариант для быстрой публикации. Свой вариант может потребовать модерации.</p>
                    <div className="flex flex-wrap items-center gap-3 mt-2">
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={useForBlogs} onChange={(e) => setUseForBlogs(e.target.checked)} />
                        <span>для блогов</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={useForPosts} onChange={(e) => setUseForPosts(e.target.checked)} />
                        <span>для постов</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={useForEvents} onChange={(e) => setUseForEvents(e.target.checked)} />
                        <span>для событий</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Затемнение при открытых панелях */}
            <div className={`page-overlay ${(settingsOpen || favoritesOpen) ? 'active' : ''}`} />
          </div>
        </div>
      </div>
    </MirrorGradientContainer>
    </>
  );
};

export default Planner; 