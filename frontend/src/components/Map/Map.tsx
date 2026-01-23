
// ...existing code...

// Внутри компонента Map (или как называется основной компонент):
// --- ВОССТАНОВЛЕНИЕ ЛОКАЛЬНОГО СОСТОЯНИЯ ДЛЯ МЕТОК ---
// (ВСТАВИТЬ ВНУТРЬ КОМПОНЕНТА, а не снаружи)
// const [markersData, setMarkersData] = useState<MarkerData[]>([]);
// useEffect(() => {
//   let mounted = true;
//   (async () => {
//     try {
//       const allMarkers = await markerService.getAllMarkers();
//       if (mounted) setMarkersData(allMarkers);
//     } catch (e) {}
//   })();
//   return () => { mounted = false; };
// }, []);
import React, { useEffect, useRef, useState, useCallback } from 'react';
import CircularProgressBar from '../ui/CircularProgressBar';
// Импортируем Leaflet - используем правильный импорт для Vite
// Leaflet может экспортироваться по-разному в зависимости от сборщика
import * as LeafletModule from 'leaflet';
// Проверяем, есть ли default export, иначе используем весь модуль
const L = (LeafletModule as any).default || (LeafletModule as any);
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../contexts/ThemeContext';
import { useMapStyle } from '../../hooks/useMapStyle';
import { MapContainer, MapWrapper, LoadingOverlay, ErrorMessage, GlobalLeafletPopupStyles } from './Map.styles';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { createPortal } from 'react-dom';
import MarkerPopup from './MarkerPopup';
import { MarkerData } from '../../types/marker';
import styled from 'styled-components';
import MapLegend from './MapLegend';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { ElegantAccordionForm } from './ElegantAccordionForm';
import { placeDiscoveryService, DiscoveredPlace } from '../../services/placeDiscoveryService';
import { GlassPanel } from '../Glass';
// AddMarkerButton и FavoritesButtonComponent убраны - теперь в ActionButtons
import MiniMarkerPopup from './MiniMarkerPopup';
import EventMiniPopup from './EventMiniPopup';
import { projectManager } from '../../services/projectManager';
import { activityService } from '../../services/activityService';
import { useRussiaRestrictions } from '../../hooks/useRussiaRestrictions';
import { canCreateMarker } from '../../services/zoneService';
import { useContentStore } from '../../stores/contentStore';
import { FEATURES } from '../../config/features';
import { getDistanceFromLatLonInKm } from '../../utils/russiaBounds';
import { getMarkerIconPath, getCategoryColor, getFontAwesomeIconName } from '../../constants/markerCategories';
import { mapFacade, type MapConfig } from '../../services/map_facade';
import { useEventsStore } from '../../stores/eventsStore';
import { MockEvent } from '../TravelCalendar/mockEvents';
import { getCategoryById } from '../TravelCalendar/TravelCalendar';
import { markerService } from '../../services/markerService';
// Импортируем фасад карты
// (mapFacade импортирован выше)
import { useEventsStore } from '../../stores/eventsStore';
import { MockEvent } from '../TravelCalendar/mockEvents';
import { getCategoryById } from '../TravelCalendar/TravelCalendar';
import { markerService } from '../../services/markerService';

// Используем централизованную систему категорий из markerCategories.ts
// Получаем цвета и иконки оттуда для единообразия
const markerCategoryStyles: { [key: string]: { color: string; icon: string; user?: boolean } } = {
  attraction: { color: '#3498db', icon: 'fa-star' },
  restaurant: { color: '#8B0000', icon: 'fa-utensils' }, // Исправлен цвет на бордовый
  hotel: { color: '#8e44ad', icon: 'fa-hotel' },
  nature: { color: '#27ae60', icon: 'fa-leaf' }, // Исправлено: было fa-tree
  culture: { color: '#f1c40f', icon: 'fa-landmark' },
  entertainment: { color: '#f39c12', icon: 'fa-gem' }, // Исправлено: было fa-masks-theater
  transport: { color: '#16a085', icon: 'fa-bus' },
  shopping: { color: '#e67e22', icon: 'fa-wallet' },
  healthcare: { color: '#e74c3c', icon: 'fa-heart' },
  education: { color: '#3498db', icon: 'fa-users' },
  service: { color: '#34495e', icon: 'fa-building' },
  other: { color: '#7f8c8d', icon: 'fa-question' },
  event: { color: '#9b59b6', icon: 'fa-calendar-check' }, // Исправлено: было fa-calendar-alt
  blog: { color: '#2ecc71', icon: 'fa-pen-nib' },
  route: { color: '#f39c12', icon: 'fa-route' },
  chat: { color: '#1abc9c', icon: 'fa-comment-dots' },
  user_poi: { color: '#e67e22', icon: 'fa-map-pin', user: true },
  default: { color: '#7f8c8d', icon: 'fa-map-marker-alt' }
};

// Стилизованный компонент для сообщения на карте
const MapMessage = styled.div`
  position: absolute;
  top: 20px; /* Сверху */
  left: 50%;
  transform: translateX(-50%); /* Центрирование по горизонтали */
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 15px 25px;
  border-radius: 8px;
  font-size: 1.2em;
  z-index: 999;
  pointer-events: none;
  text-align: center;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
`;

interface MapProps {
  center: [number, number];
  zoom: number;
  markers: MarkerData[];
  onMapClick?: (coordinates: [number, number]) => void;
  onHashtagClickFromPopup?: (hashtag: string) => void;
  flyToCoordinates?: [number, number] | null;
  selectedMarkerIdForPopup?: string | null;
  setSelectedMarkerIdForPopup: (id: string | null) => void; // Добавляем функцию для закрытия попапа
  onAddToFavorites: (marker: MarkerData) => void;
  onRemoveFromFavorites?: (id: string) => void;
  setSelectedMarkerIds?: React.Dispatch<React.SetStateAction<string[]>> | ((ids: string[]) => void);
  onAddToBlog?: (marker: MarkerData) => void; // Функция для добавления метки в блог
  onFavoritesClick?: () => void; // Функция для открытия избранного
  favoritesCount?: number; // Количество избранных элементов
  onBoundsChange?: (bounds: { north: number; south: number; east: number; west: number }) => void; // Обработчик изменения границ карты
  radius: number;
  isAddingMarkerMode?: boolean; // Режим добавления метки (управляется извне)
  onAddMarkerModeChange?: (enabled: boolean) => void; // Функция для изменения режима добавления метки
  legendOpen?: boolean; // Состояние открытия легенды (управляется извне)
  onLegendOpenChange?: (open: boolean) => void; // Функция для изменения состояния легенды
  isFavorite: (marker: MarkerData) => boolean;
  mapSettings: {
    mapType: string;
    showTraffic: boolean;
    showBikeLanes: boolean;
    showHints: boolean;
    themeColor: string;
  };
  filters: {
    categories: string[];
    radiusOn: boolean;
    radius: number;
    preset: string | null;
  };
  searchRadiusCenter: [number, number];
  onSearchRadiusCenterChange: (center: [number, number]) => void;
  routeLine?: [number, number][];
  selectedMarkerIds?: string[]; // ID меток с галочками в FavoritesPanel
  zones?: Array<{ severity?: string; polygons: number[][][]; name?: string; type?: string }>;
  routeData?: {
    id: string;
    title: string;
    polyline: [number, number][];
    markers: any[];
  } | null;
}

// Сохраняем L в глобальной переменной для доступа из фасада
if (typeof globalThis !== 'undefined') {
  (globalThis as any).L = L;
}

// Исправляем проблему с иконками Leaflet
if ((L.Icon.Default.prototype as any)._getIconUrl) {
  try {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
  } catch (e) {
    console.debug('Error removing legacy Leaflet _getIconUrl', e);
  }
}
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

export const defaultMarkerIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Вынесем функцию выбора tileLayer по mapType
function getTileLayer(mapType: string) {
  switch (mapType) {
    case 'dark':
      return {
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        attribution: '© OpenStreetMap contributors, © CARTO'
      };
    case 'satellite':
      return {
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '© OpenStreetMap contributors, © OpenTopoMap'
      };
    default:
      return {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '© OpenStreetMap contributors'
      };
  }
}

// Новая функция для получения дополнительных слоев
function getAdditionalLayers(showTraffic: boolean, showBikeLanes: boolean) {
  const layers: L.TileLayer[] = [];

  if (showTraffic) {
    // Используем специальный слой для пробок (симуляция)
    const trafficLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      opacity: 0.4,
      className: 'traffic-layer',
      // Добавляем специальные параметры для "пробок"
      zIndex: 1000
    });
    layers.push(trafficLayer);
  }

  if (showBikeLanes) {
    // Слой с велосипедными дорожками (симуляция)
    const bikeLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      opacity: 0.3,
      className: 'bike-lanes-layer',
      // Добавляем специальные параметры для велодорожек
      zIndex: 1001
    });
    layers.push(bikeLayer);
  }

  return layers;
}

// Исправим функцию для создания визуальных индикаторов
function createLayerIndicator(layerType: 'traffic' | 'bike') {
  const div = document.createElement('div');
  div.className = 'layer-indicator';
  div.style.cssText = `
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 1000;
    background: ${layerType === 'traffic' ? '#ff6b6b' : '#4ecdc4'};
    color: white;
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: bold;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    margin: 5px;
  `;
  div.innerHTML = `${layerType === 'traffic' ? '🚗 Пробки' : '🚴 Велодорожки'} ВКЛ`;

  return div;
}


const MapComponent: React.FC<MapProps> = ({
  center, zoom, markers, onMapClick, onHashtagClickFromPopup,
  flyToCoordinates, selectedMarkerIdForPopup, setSelectedMarkerIdForPopup, onAddToFavorites, onAddToBlog, isFavorite,
  onFavoritesClick, favoritesCount, mapSettings, filters, searchRadiusCenter, onSearchRadiusCenterChange, selectedMarkerIds, onBoundsChange, zones = [], routeData, isAddingMarkerMode: externalIsAddingMarkerMode, onAddMarkerModeChange, legendOpen: externalLegendOpen, onLegendOpenChange,
  onRemoveFromFavorites, setSelectedMarkerIds
}) => {

  // --- ВОССТАНОВЛЕНИЕ ЛОКАЛЬНОГО СОСТОЯНИЯ ДЛЯ МЕТОК ---
  const [markersData, setMarkersData] = useState<MarkerData[]>([]);

  // Загружаем метки: если `markers` переданы пропсом — используем их, иначе делаем fetch.
  useEffect(() => {
    let mounted = true;

    // Если проп `markers` передан и непустой — используем его как источник правды
    if (Array.isArray(markers) && markers.length > 0) {
      setMarkersData(markers);
      return () => { mounted = false; };
    }

    // Если проп `markers` пустой, попробуем взять внешние маркеры из фасада (MapPage может их туда записать)
    try {
      const ext = (mapFacade as any)?.INTERNAL?.externalMarkers;
      if (Array.isArray(ext) && ext.length > 0) {
        setMarkersData(ext as MarkerData[]);
        return () => { mounted = false; };
      }
    } catch (e) {
      // ignore
    }

    (async () => {
      try {
        const allMarkers = await markerService.getAllMarkers();
        if (mounted) setMarkersData(allMarkers);
      } catch (e) {
        // ignore
      }
    })();

    return () => { mounted = false; };
  }, [markers]);

  const { t } = useTranslation();
  const { isDarkMode } = useTheme();
  // ВАЖНО: используем store напрямую для реактивности при изменении панелей
  const leftContent = useContentStore((state) => state.leftContent);
  const rightContent = useContentStore((state) => state.rightContent);
  // Двухоконный режим - когда есть посты справа
  const isTwoPanelMode = rightContent !== null;
  const mapRef = useRef<L.Map | null>(null);
  const prevTwoPanelModeRef = useRef<boolean>(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const initRetryRef = useRef<number>(0);
  const [portalEl] = useState<HTMLElement | null>(() => {
    if (typeof document !== 'undefined') {
      let el = document.getElementById('global-map-root') as HTMLElement | null;
      if (!el) {
        el = document.createElement('div');
        el.id = 'global-map-root';
        document.body.appendChild(el);
      }
      return el;
    }
    return null;
  });
  // Не выполняем отрисовку портала здесь — `mapContent` определяется ниже,
  // поэтому рендер с использованием `createPortal` должен происходить
  // в финальной части компонента, после формирования `mapContent`.

  // Наблюдатель: пытаемся инициализировать карту, когда контейнер получает реальные размеры
  // Единая инициализация карты через projectManager
  useEffect(() => {
    const container = mapContainerRef.current as HTMLElement || document.getElementById('map');
    if (!container) return;
    setIsLoading(true);
    const config: MapConfig = {
      provider: 'leaflet',
      center,
      zoom,
      markers: []
    };
    projectManager.initializeMap(container, { ...config, preserveState: true } as any)
      .then(() => {
        setIsLoading(false);
      })
      .catch((err) => {
        setIsLoading(false);
        setError('Ошибка инициализации карты: ' + (err?.message || err));
      });
    // Не нужно повторять инициализацию — rely on projectManager
  }, [center, zoom]);

  // Устанавливаем CSS-переменную с высотой хедера страницы, чтобы
  // карта могла корректно смещаться вниз при использовании фона/viewport карты.
  useEffect(() => {
    const setFacadeMapTop = () => {
      try {
        const headerEl = document.querySelector('.page-header') || document.querySelector('header');
        const h = headerEl ? (headerEl as HTMLElement).offsetHeight : 0;
        document.documentElement.style.setProperty('--facade-map-top', `${h}px`);
        // После изменения переменной — попробуем обновить размер карты
        if (mapRef.current) {
          // Немного отложим, чтобы браузер применил новые размеры
          setTimeout(() => {
            try {
              mapRef.current?.invalidateSize();
            } catch (e) {
              console.debug('Map.invalidateSize error', e);
            }
          }, 120);
        }
      } catch (e) {
        // ignore
      }
    };

    setFacadeMapTop();
    window.addEventListener('resize', setFacadeMapTop);
    return () => window.removeEventListener('resize', setFacadeMapTop);
  }, []);

  // Управление центром карты при двухоконном режиме
  // В двухоконном режиме смещаем центр карты влево, чтобы он был в центре левой половины
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;
    const wasInTwoPanelMode = prevTwoPanelModeRef.current;

    // Если режим изменился
    if (wasInTwoPanelMode !== isTwoPanelMode) {
      prevTwoPanelModeRef.current = isTwoPanelMode;

      try {
        // Обновляем размер карты
        map.invalidateSize();

        if (isTwoPanelMode) {
          // В двухоконном режиме смещаем карту влево (панель справа занимает ~50%)
          // Смещаем центр на 25% ширины контейнера вправо, чтобы видимый центр был в левой половине
          const containerWidth = map.getContainer().offsetWidth;
          const offset = Math.floor(containerWidth * 0.25);
          map.panBy([offset, 0], { animate: true, duration: 0.3 });
        } else {
          // При возврате в одноэкранный режим смещаем обратно
          const containerWidth = map.getContainer().offsetWidth;
          const offset = Math.floor(containerWidth * 0.25);
          map.panBy([-offset, 0], { animate: true, duration: 0.3 });
        }
      } catch (e) {
        // ignore
      }
    }
  }, [isTwoPanelMode]);

  // Блок отладки удален - больше не нужен

  // Хук для российских ограничений
  const russiaRestrictions = useRussiaRestrictions();
  const activePopupRoots = useRef<Record<string, Root>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [progress] = useState(0); // 0-100
  const [error, setError] = useState<string | null>(null);
  const mapStyle = useMapStyle();


  // Подписка на события из календаря
  const openEvents = useEventsStore((state) => state.openEvents);
  const selectedEvent = useEventsStore((state) => state.selectedEvent);
  const setSelectedEvent = useEventsStore((state) => state.setSelectedEvent);

  // Управление режимом добавления метки: если передан проп, используем его, иначе внутреннее состояние
  const [internalIsAddingMarkerMode, setInternalIsAddingMarkerMode] = useState(false);
  const isAddingMarkerMode = externalIsAddingMarkerMode ?? internalIsAddingMarkerMode;

  const setIsAddingMarkerMode = useCallback((enabled: boolean) => {
    if (onAddMarkerModeChange) {
      onAddMarkerModeChange(enabled);
    } else {
      setInternalIsAddingMarkerMode(enabled);
    }
    if (enabled) {
      setMapMessage('🎯 Кликните на карту, чтобы добавить метку');
    } else {
      setMapMessage(null);
    }
  }, [onAddMarkerModeChange]);

  // Синхронизация внешнего состояния с сообщением
  useEffect(() => {
    if (externalIsAddingMarkerMode !== undefined) {
      if (externalIsAddingMarkerMode) {
        setMapMessage('🎯 Кликните на карту, чтобы добавить метку');
      } else {
        setMapMessage(null);
      }
    }
  }, [externalIsAddingMarkerMode]);

  const [coordsForNewMarker, setCoordsForNewMarker] = useState<[number, number] | null>(null);
  const [tempMarker, setTempMarker] = useState<L.Marker | null>(null);
  const [mapMessage, setMapMessage] = useState<string | null>(null);
  const [showCultureMessage, setShowCultureMessage] = useState<boolean>(true); // Показывать ли сообщение о культуре меток

  // Состояние для обнаруженного места
  const [discoveredPlace, setDiscoveredPlace] = useState<DiscoveredPlace | null>(null);
  const [isDiscoveringPlace, setIsDiscoveringPlace] = useState(false);

  const [miniPopup, setMiniPopup] = useState<{
    marker: MarkerData;
    position: { x: number; y: number };
  } | null>(null);

  // Мини-попап для событий
  const [eventMiniPopup, setEventMiniPopup] = useState<{
    event: MockEvent;
    position: { x: number; y: number };
  } | null>(null);

  // Используем useRef для получения актуальных значений состояния внутри обработчика событий Leaflet
  const isAddingMarkerModeRef = useRef(isAddingMarkerMode);
  const tempMarkerRef = useRef(tempMarker);

  const markerClusterGroupRef = useRef<L.LayerGroup | null>(null);

  // Управление легендой: если передан проп, используем его, иначе внутреннее состояние
  const [internalLegendOpen, setInternalLegendOpen] = useState(false);
  const legendOpen = externalLegendOpen ?? internalLegendOpen;

  const setLegendOpen = useCallback((open: boolean) => {
    if (onLegendOpenChange) {
      onLegendOpenChange(open);
    } else {
      setInternalLegendOpen(open);
    }
  }, [onLegendOpenChange]);

  const lastMiniPopupMarkerId = useRef<string | null>(null);

  // --- Новый useRef для tileLayer, чтобы можно было менять слой без пересоздания карты ---
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Примечание: Обработка ошибок расширений браузера теперь централизована в main.tsx

  // Функция для обнаружения места по координатам
  const handlePlaceDiscovery = async (latitude: number, longitude: number) => {
    try {
      setIsDiscoveringPlace(true);
      setMapMessage('🔍 Ищем информацию об этом месте...');

      // Проверяем, есть ли уже метка
      const hasExistingMarker = await placeDiscoveryService.checkExistingMarker(latitude, longitude);
      if (hasExistingMarker) {
        setMapMessage('⚠️ Здесь уже есть метка');
        setTimeout(() => setMapMessage(null), 3000);
        setIsDiscoveringPlace(false);
        return false;
      }

      // Ищем место через сервис
      const searchResult = await placeDiscoveryService.discoverPlace(latitude, longitude);

      if (searchResult.places.length > 0 && searchResult.bestMatch) {
        // Устанавливаем обнаруженное место
        setDiscoveredPlace(searchResult.bestMatch);
        setMapMessage(null);
        setIsDiscoveringPlace(false);
        return true; // Место найдено
      } else {
        setMapMessage('ℹ️ Место не найдено, можно добавить вручную');
        setTimeout(() => setMapMessage(null), 3000);
        setIsDiscoveringPlace(false);
        return false; // Место не найдено
      }
    } catch (error) {
      setMapMessage('❌ Ошибка при поиске места');
      setTimeout(() => setMapMessage(null), 3000);
      setIsDiscoveringPlace(false);
      return false;
    }
  };

  // Функции для работы с геопоиском удалены - теперь геопоиск интегрирован в форму

  // Вспомогательная функция для получения названия источника удалена - больше не используется

  // Функция для добавления новой метки
  const handleAddMarker = async (data: any) => {
    try {
      // Проверяем авторизацию
      const token = localStorage.getItem('token');
      if (!token) {
        setMapMessage('Ошибка: необходимо авторизоваться');
        setTimeout(() => setMapMessage(null), 3000);
        return;
      }

      // Проверяем границы РФ
      if (FEATURES.GEOGRAPHIC_RESTRICTIONS_ENABLED) {
        const coordinateCheck = russiaRestrictions.checkCoordinates(data.latitude, data.longitude);
        if (!coordinateCheck.isValid) {
          setMapMessage(`Ошибка: ${coordinateCheck.errorMessage}`);
          setTimeout(() => setMapMessage(null), 5000);
          return;
        }

        // Проверяем запретные зоны
        const zoneCheck = await canCreateMarker(data.latitude, data.longitude);
        if (!zoneCheck.allowed) {
          setMapMessage(`Ошибка: ${zoneCheck.reason}`);
          setTimeout(() => setMapMessage(null), 5000);
          return;
        }
      }

      // Создаем объект для markerService.createMarker
      const markerData = {
        title: data.title,
        description: data.description,
        latitude: data.latitude,
        longitude: data.longitude,
        category: data.category,
        hashtags: data.hashtags || '',
        photoUrls: data.photoUrls || '',
        address: data.address || ''
      };

      // Добавляем метку через API
      const newMarker = await markerService.createMarker(markerData);

      // Создаем активность для создания метки
      await activityService.createActivityHelper(
        'marker_created',
        'marker',
        newMarker.id,
        {
          title: newMarker.title,
          category: newMarker.category,
          coordinates: [newMarker.latitude, newMarker.longitude]
        }
      );

      // Добавляем новый маркер в локальное состояние
      setMarkersData(prev => [...prev, newMarker]);

      // Показываем сообщение об успехе
      setMapMessage('Метка успешно добавлена!');
      setTimeout(() => setMapMessage(null), 3000);

      // Новый маркер уже добавлен выше

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      setMapMessage(`Ошибка при добавлении метки: ${errorMessage}`);
      setTimeout(() => setMapMessage(null), 5000);
    }
  };

  useEffect(() => {
    isAddingMarkerModeRef.current = isAddingMarkerMode;
  }, [isAddingMarkerMode]);

  useEffect(() => {
    tempMarkerRef.current = tempMarker;
  }, [tempMarker]);



  // useEffect для ИНИЦИАЛИЗАЦИИ КАРТЫ
  // Инициализируем карту когда левая панель активна (map или planner) ИЛИ
  // когда сам контейнер карты видим в DOM (пользователь открыл вкладку вручную).
  // Это предотвращает предзагрузку карты при старте, но позволяет инициализировать
  // её при явном отображении контейнера (например, по клику пользователя).
  useEffect(() => {
    const container = mapContainerRef.current || document.getElementById('map');
    const isContainerVisible = (() => {
      if (!container) return false;
      try {
        const style = globalThis.window?.getComputedStyle(container as Element);
        if (!style) return false;
      }
    })();

    if (!(leftContent === 'map' || leftContent === 'planner' || isContainerVisible)) {
      // Если ни панель не активна и контейнер не видим — ничего не делаем
      console.debug('Map init skipped: leftContent=', leftContent, 'containerVisible=', isContainerVisible);
      return;
    }
    // Отладка удалена

    // Если карта уже инициализирована — ничего не делаем
    if (mapRef.current) {
      return;
    }

    // КРИТИЧНО: Проверяем видимость контейнера перед инициализацией
    // Если контейнер скрыт через visibility, ждем пока он станет видимым
    const checkVisibility = () => {
      const container = mapContainerRef.current || document.getElementById('map');
      if (container) {
        const style = globalThis.window?.getComputedStyle(container as Element);
        if (!style) return false;
        return false;
      };

      const initMapAndLoadMarkers = async () => {
        // Начало initMapAndLoadMarkers
        setIsLoading(true);
        setError(null);
        try {
          // Получаем контейнер карты - используем ref или ждем пока DOM будет готов
          let mapContainer = mapContainerRef.current || document.getElementById('map');
          // Контейнер проверен

          if (!mapContainer) {
            // Ожидание контейнера
            // Ждем немного и пробуем снова (до 2 секунд)
            let attempts = 0;
            while (!mapContainer && attempts < 20) {
              await new Promise(resolve => setTimeout(resolve, 100));
              mapContainer = mapContainerRef.current || document.getElementById('map');
              attempts++;
              if (mapContainer) {
                // Контейнер найден
              }
            }
          }

          if (!mapContainer) {
            // ОШИБКА: Контейнер не найден
            throw new Error('Контейнер карты #map не найден в DOM после ожидания');
          }

          // КРИТИЧНО: Проверяем, что контейнер имеет размеры и видим
          // Используем IntersectionObserver для проверки видимости контейнера
          const checkVisibility = (element: HTMLElement): boolean => {
            const style = window.getComputedStyle(element);
            const isVisible = style.visibility !== 'hidden' && style.display !== 'none';
            const hasSize = element.offsetWidth > 0 && element.offsetHeight > 0;
            return isVisible && hasSize;
          };

          // Ждем, пока контейнер станет видимым и получит размеры
          let sizeAttempts = 0;
          const maxSizeAttempts = 50; // Увеличиваем до 5 секунд для скрытых контейнеров

          while (!checkVisibility(mapContainer) && sizeAttempts < maxSizeAttempts) {
            await new Promise(resolve => setTimeout(resolve, 100));
            sizeAttempts++;
          }

          // КРИТИЧНО: Проверяем размеры контейнера после ожидания
          // Если контейнер скрыт, но имеет размеры - все равно инициализируем
          if (mapContainer.offsetWidth === 0 || mapContainer.offsetHeight === 0) {
            // Контейнер не имеет размеров — попробуем отложить и повторить инициализацию несколько раз
            if (initRetryRef.current < 5) {
              initRetryRef.current += 1;
              setTimeout(() => {
                initMapAndLoadMarkers().catch((e) => console.debug('initMapAndLoadMarkers retry error', e));
              }, 300);
              return;
            }
            // После нескольких попыток — фиксируем ошибку
            // setIsLoading(false); // теперь управляется через прогресс
            setError('Контейнер карты не имеет размеров');
            return;
          }

          // Контейнер готов

          // Используем mapFacade для инициализации карты
          const config: MapConfig = {
            provider: 'leaflet',
            center,
            zoom,
            markers: [] // Маркеры добавляются отдельно через useEffect
          };

          // Сначала проверим, есть ли зарегистрированный фоновый API и используй его
          let initResult: any = null;
          try {
            const registeredApi = (mapFacade as any).getRegisteredApi ? (mapFacade as any).getRegisteredApi() : (mapFacade as any).INTERNAL?.api;
            if (registeredApi && (registeredApi.map || registeredApi.mapInstance)) {
              initResult = registeredApi;
            }
          } catch (e) {
            console.debug('Map ignored error', e);
          }

          // Если фоновый API не найден — инициализируем фасад (с preserveState:true)
          if (!initResult) {
            let initAttempts = 0;
            const maxInitAttempts = 3;
            while (initAttempts < maxInitAttempts) {
              try {
                initResult = await projectManager.initializeMap(mapContainer, { ...config, preserveState: true } as any);
                break;
              } catch (err) {
                initAttempts++;
                console.warn('mapFacade.initialize failed, attempt', initAttempts, err);
                if (initAttempts >= maxInitAttempts) {
                  throw err;
                }
                // wait with backoff
                await new Promise(resolve => setTimeout(resolve, 300 * initAttempts));
              }
            }
          }

          // Попытка получить экземпляр карты из разных возможных мест
          const facadeApi = (mapFacade as any)?.INTERNAL?.api || initResult || {};
          if (facadeApi && (facadeApi as any).map) {
            mapRef.current = (facadeApi as any).map as L.Map;
          } else if (facadeApi && (facadeApi as any).mapInstance) {
            mapRef.current = (facadeApi as any).mapInstance as L.Map;
          } else if (initResult && (initResult as any).map) {
            mapRef.current = (initResult as any).map as L.Map;
          } else if ((globalThis as any).L) {
            // Fallback: если facade не вернул карту, попробуем инициализировать Leaflet напрямую
            try {
              const maybeMap = L.map(mapContainer, { center, zoom });
              L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(maybeMap);
              mapRef.current = maybeMap;

              // Register the created map instance on the facade INTERNAL.api so
              // later calls to mapFacade.clear() / switchToRenderer() can clean it up.
              try {
                (mapFacade as any).INTERNAL = (mapFacade as any).INTERNAL || {};
                (mapFacade as any).INTERNAL.api = (mapFacade as any).INTERNAL.api || {};
                (mapFacade as any).INTERNAL.api.map = maybeMap;
                (mapFacade as any).INTERNAL.api.clear = () => {
                  try { maybeMap.remove(); } catch (e) { console.debug('maybeMap.remove error', e); }
                };
              } catch (e) {
                console.debug('mapFacade registration error', e);
              }
            } catch (err) {
              console.debug('Fallback Leaflet init error', err);
            }
          }

          if (mapRef.current) {
            // Карта получена
            // Фасад вернул карту - используем её

            // Добавляем tileLayer при необходимости
            const tileLayerInfo = getTileLayer(mapSettings.mapType);

            const map = mapRef.current;

            // Если mapRef.current не является Leaflet-инстансом, попробуем извлечь внутреннюю карту или создать Leaflet-фоллбек
            if (mapRef.current && typeof (mapRef.current as any).addLayer !== 'function') {
              // Попробуем получить вложенный экземпляр карты из фасада/initResult
              const possibleInner = (facadeApi as any)?.map || (facadeApi as any)?.mapInstance || (initResult && (initResult as any).map) || (initResult && (initResult as any).mapInstance);
              if (possibleInner && typeof possibleInner.addLayer === 'function') {
                mapRef.current = possibleInner as L.Map;
              } else {
                // Принудительный fallback: создаём собственную Leaflet карту и регистрируем её в фасаде
                try {
                  const maybeMap = L.map(mapContainer, { center, zoom });
                  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(maybeMap);
                  mapRef.current = maybeMap;
                  try {
                    (mapFacade as any).INTERNAL = (mapFacade as any).INTERNAL || {};
                    (mapFacade as any).INTERNAL.api = (mapFacade as any).INTERNAL.api || {};
                    (mapFacade as any).INTERNAL.api.map = maybeMap;
                    (mapFacade as any).INTERNAL.api.clear = () => { try { maybeMap.remove(); } catch (e) { console.debug('maybeMap.remove error', e); } };
                  } catch (e) { console.debug('mapFacade registration error', e); }
                } catch (e) {
                  console.debug('Fallback createLeafletMap error', e);
                }
              }
            }

            // Убедимся, что у карты есть tileLayer (для OpenStreetMap)
            if (mapSettings.mapType === 'light') {
              // Проверяем, есть ли уже tileLayer
              let hasTileLayer = false;
              map.eachLayer((layer: any) => {
                if (layer instanceof L.TileLayer &&
                  layer._url === 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png') {
                  hasTileLayer = true;
                  tileLayerRef.current = layer;
                }
              });

              // Если нет - добавляем
              if (!hasTileLayer) {
                const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                  attribution: '© OpenStreetMap contributors',
                  maxZoom: 19,
                  subdomains: 'abc',
                }).addTo(map);
                tileLayerRef.current = tileLayer;
              }
            } else {
              // Для других типов карт удаляем существующий tileLayer и добавляем нужный
              map.eachLayer((layer: any) => {
                if (layer instanceof L.TileLayer) {
                  map.removeLayer(layer);
                }
              });

              const tileLayer = L.tileLayer(tileLayerInfo.url, {
                attribution: tileLayerInfo.attribution,
                maxZoom: 19,
                subdomains: 'abc',
              }).addTo(map);
              tileLayerRef.current = tileLayer;
            }

            // Добавляем дополнительные слои при инициализации
            const additionalLayers = getAdditionalLayers(
              mapSettings.showTraffic,
              mapSettings.showBikeLanes
            );
            additionalLayers.forEach(layer => {
              layer.addTo(map);
            });

            // Добавляем zoom control если его нет
            if (!map.zoomControl) {
              L.control.zoom({
                position: 'bottomright',
              }).addTo(map);
            }
          }

          // КРИТИЧНО: Вызываем invalidateSize после небольшой задержки, чтобы убедиться что контейнер отрендерился
          setTimeout(() => {
            if (mapRef.current) {
              try {
                mapRef.current.invalidateSize();
                // invalidateSize вызван
              } catch (e) {
                // Ошибка invalidateSize
              }
            }
          }, 100);

          // КРИТИЧНО: Удаляем группу кластеров, созданную фасадом, если она есть
          // Фасад создает свою группу кластеров (leafletAdapter.ts:44), но мы создаем свою в Map.tsx
          // Нужно удалить группу фасада, чтобы избежать конфликта
          mapRef.current!.eachLayer((layer: any) => {
            // Проверяем, является ли слой группой кластеров (созданной фасадом)
            if (layer && typeof layer.getLayers === 'function' && layer !== markerClusterGroupRef.current) {
              // Это может быть группа кластеров от фасада - удаляем её
              try {
                mapRef.current!.removeLayer(layer);
              } catch (e) {
                // Игнорируем ошибки удаления
              }
            }
          });

          // Обработчик изменения границ карты для ленивой загрузки
          mapRef.current!.on('moveend', () => {
            if (onBoundsChange && mapRef.current) {
              const bounds = mapRef.current.getBounds();
              if (
                bounds &&
                typeof bounds.getNorth === 'function' &&
                typeof bounds.getSouth === 'function' &&
                typeof bounds.getEast === 'function' &&
                typeof bounds.getWest === 'function'
              ) {
                onBoundsChange({
                  north: bounds.getNorth(),
                  south: bounds.getSouth(),
                  east: bounds.getEast(),
                  west: bounds.getWest()
                });
              } else {
                // Логируем ошибку для отладки
                console.error('Некорректный объект bounds в moveend:', bounds);
              }
            }
          });

          // Обработчик клика по карте для режима добавления метки
          mapRef.current!.on('click', async (e: L.LeafletMouseEvent) => {
            if (isAddingMarkerModeRef.current) {
              if (tempMarkerRef.current) {
                mapRef.current!.removeLayer(tempMarkerRef.current);
              }

              // Ставим метку ТОЧНО там, где пользователь кликнул
              const clickedLatLng = e.latlng;

              // Центрируем карту так, чтобы метка оказалась на 1/4 высоты (3/4 снизу) и по центру по горизонтали
              const zoom = mapRef.current!.getZoom();
              const mapSize = mapRef.current!.getSize();
              const targetScreenY = mapSize.y * 0.25; // 1/4 высоты сверху
              const screenCenterY = mapSize.y / 2;
              const offsetY = targetScreenY - screenCenterY;
              const projectedClick = mapRef.current!.project(clickedLatLng, zoom);
              const targetCenterPoint = L.point(projectedClick.x, projectedClick.y - offsetY);
              const targetCenterLatLng = mapRef.current!.unproject(targetCenterPoint, zoom);
              mapRef.current!.setView(targetCenterLatLng, zoom, { animate: true });

              const tempIcon = L.divIcon({
                className: 'temp-marker-icon',
                html: '<div style="background-color: red; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3); z-index: 3000;"></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10],
              });

              // Создаём метку ТОЧНО там, где пользователь кликнул
              const newTempMarker = L.marker(clickedLatLng, { icon: tempIcon }).addTo(mapRef.current!);
              setTempMarker(newTempMarker);

              // Автоматически обнаруживаем место и показываем форму
              const placeFound = await handlePlaceDiscovery(clickedLatLng.lat, clickedLatLng.lng);
              setCoordsForNewMarker([clickedLatLng.lat, clickedLatLng.lng]);

              if (!placeFound) {
                setMapMessage('ℹ️ Место не найдено, можно добавить вручную');
                setTimeout(() => setMapMessage(null), 3000);
              }

              setIsAddingMarkerMode(false);
              setMapMessage(null);
            } else {
              // Обычный клик по карте - ничего не делаем
            }

            if (onMapClick) {
              onMapClick([e.latlng.lat, e.latlng.lng]);
            }
          });

          // --- Загрузка маркеров после инициализации карты ---
          // REMOVED: markerService.getAllMarkers() is now handled in MapPage.tsx
          // const fetchedMarkers = await markerService.getAllMarkers();
          // setMarkersData(fetchedMarkers);
          // --------------------------------------------------

          // Инициализация завершена
          setIsLoading(false);
        } catch (err) {
          // КРИТИЧНО: Детальное логирование ошибок
          const errMsg = err instanceof Error ? err.message : String(err);
          // ОШИБКА

          // Игнорируем ошибки расширений браузера (они не критичны)
          if (errMsg.includes('runtime.lastError') ||
            errMsg.includes('message port closed') ||
            errMsg.includes('Could not establish connection')) {
            // Игнорируем ошибку расширения
            // Продолжаем инициализацию, если это только ошибка расширения
            if (mapRef.current) {
              // Карта инициализирована
              setIsLoading(false);
              return;
            }
          }

          // Показываем ошибку только если это не ошибка расширения браузера
          // И только если карта действительно не инициализирована
          if (!errMsg.includes('runtime.lastError') &&
            !errMsg.includes('message port closed') &&
            !errMsg.includes('Could not establish connection') &&
            !mapRef.current) {
            // КРИТИЧЕСКАЯ ОШИБКА
            setError(t('map.error.initialization') || 'Ошибка инициализации карты');
          } else if (mapRef.current) {
            // Если карта инициализирована, убираем ошибку
            // Карта инициализирована
            setError(null);
          }
          setIsLoading(false);
        }
      };

      // Вызываем инициализацию
      initMapAndLoadMarkers();

      return () => {
        // Cleanup
        if (mapRef.current) {
          Object.values(activePopupRoots.current).forEach((root) => {
            try {
              root.unmount();
            } catch (err) {
              // Silent cleanup error
            }
          });
          activePopupRoots.current = {};

          if (tempMarkerRef.current) {
            mapRef.current.removeLayer(tempMarkerRef.current);
            tempMarkerRef.current = null;
          }

          // Не вызываем mapFacade.clear() здесь — позволяем фасаду и фоновым
          // инстансам корректно сохранять состояние при переключениях панелей.
          mapRef.current = null;
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leftContent]); // Инициализируем при монтировании и при смене leftContent

  // КРИТИЧНО: Отслеживаем изменение размера панели и обновляем размер карты
  // Когда leftContent или rightContent меняются, размер панели может измениться
  useEffect(() => {
    if (!mapRef.current) return;

    // Немедленно обновляем размер карты
    try {
      mapRef.current.invalidateSize();
    } catch (e) {
      // Ошибка invalidateSize
    }

    // Ждем завершения CSS transition (300ms) перед вторым обновлением размера
    const timeoutId = setTimeout(() => {
      if (mapRef.current) {
        try {
          mapRef.current.invalidateSize();
          // invalidateSize вызван
        } catch (e) {
          // Ошибка invalidateSize
        }
      }
    }, 350); // Немного больше чем transition duration (300ms)

    return () => clearTimeout(timeoutId);
  }, [leftContent, rightContent]);

  // КРИТИЧНО: Отслеживаем видимость панели через IntersectionObserver
  // Принудительно обновляем карту когда панель становится видимой
  useEffect(() => {
    if (!mapRef.current || !mapContainerRef.current) return;

    const container = mapContainerRef.current;
    let observer: IntersectionObserver | null = null;

    // Используем IntersectionObserver для отслеживания видимости
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.intersectionRatio > 0) {
              // Панель стала видимой - обновляем карту
              if (mapRef.current) {
                setTimeout(() => {
                  if (mapRef.current) {
                    try {
                      mapRef.current.invalidateSize();
                      // invalidateSize через IntersectionObserver
                    } catch (e) {
                      // Ошибка invalidateSize
                    }
                  }
                }, 100);
              }
            }
          });
        },
        {
          threshold: [0, 0.1, 0.5, 1.0], // Срабатывает при любой видимости
          rootMargin: '0px'
        }
      );

      observer.observe(container);
    }

    return () => {
      if (observer) {
        observer.disconnect();
      }
    };
  }, []);

  // Cleanup при размонтировании
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        Object.values(activePopupRoots.current).forEach((root) => {
          try {
            root.unmount();
          } catch (err) {
            // Silent cleanup error
          }
        });
        activePopupRoots.current = {};

        if (tempMarkerRef.current) {
          mapRef.current.removeLayer(tempMarkerRef.current);
          tempMarkerRef.current = null;
        }

        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // --- Новый useEffect: реагируем на смену mapSettings.mapType ---
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    const tileLayerInfo = getTileLayer(mapSettings.mapType);

    // Удаляем старый слой
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    // Добавляем новый слой
    const newTileLayer = L.tileLayer(tileLayerInfo.url, {
      attribution: tileLayerInfo.attribution,
      maxZoom: 19,
      subdomains: 'abc',
    }).addTo(map);
    tileLayerRef.current = newTileLayer;
  }, [mapSettings.mapType]);

  // --- Новый useEffect: обработка пробок и велодорожек ---
  useEffect(() => {
    if (!mapRef.current) {
      return;
    }

    const map = mapRef.current;

    // Удаляем старые дополнительные слои и индикаторы
    let removedCount = 0;
    map.eachLayer((layer: any) => {
      if (layer instanceof L.TileLayer &&
        ((layer as any).getContainer?.()?.className?.includes('traffic-layer') ||
          (layer as any).getContainer?.()?.className?.includes('bike-lanes-layer'))) {
        map.removeLayer(layer);
        removedCount++;
      }
    });

    // Удаляем старые индикаторы
    const oldIndicators = document.querySelectorAll('.layer-indicator');
    oldIndicators.forEach(indicator => indicator.remove());

    // Добавляем новые слои - нужен Leaflet
    if (L) {
      const additionalLayers = getAdditionalLayers(mapSettings.showTraffic, mapSettings.showBikeLanes);

      additionalLayers.forEach((layer) => {
        layer.addTo(map);
        // Добавляем индикатор для каждого слоя
        const layerType = (layer as any).getContainer?.()?.className?.includes('traffic-layer') ? 'traffic' : 'bike';
        const indicator = createLayerIndicator(layerType);
        map.getContainer().appendChild(indicator);
      });
    }
  }, [mapSettings.showTraffic, mapSettings.showBikeLanes]);

  // useEffect для обработки изменений center и zoom из пропсов
  // useEffect(() => {
  //   if (mapRef.current) {
  //     const currentCenter = mapRef.current.getCenter();
  //     const currentZoom = mapRef.current.getZoom();
  //     if (currentCenter.lat !== center[0] || currentCenter.lng !== center[1] || currentZoom !== zoom) {
  //       // Updating map view due to prop changes
  //       mapRef.current.setView(center, zoom);
  //     }
  //   }
  // }, [center, zoom]); // Зависит от пропсов center и zoom

  // useEffect для РЕНДЕРИНГА МАРКЕРОВ (реагирует на изменения markersData)
  useEffect(() => {
    if (!mapRef.current) return;

    // Деструктурируем для зависимостей
    const { radiusOn, radius } = filters;
    const { themeColor, showHints } = mapSettings;
    const [searchRadiusCenterLat, searchRadiusCenterLng] = searchRadiusCenter;

    // Объявляем переменные для стилей вне функции, чтобы они были доступны в cleanup
    let style: HTMLStyleElement | null = null;
    let highPriorityStyle: HTMLStyleElement | null = null;

    // Leaflet уже загружен через прямой импорт, ничего не делаем
    const initLeafletForMarkers = () => {
      if (!mapRef.current || !L || !(mapRef.current instanceof L.Map)) return;

      mapRef.current.eachLayer((layer: any) => {
        if (L && layer instanceof L.Marker && layer !== tempMarkerRef.current) { // Используем ref
          mapRef.current?.removeLayer(layer);
        }
      });

      // --- КЛАСТЕРИЗАЦИЯ ---
      // Удаляем старую группу кластеров, если есть
      if (markerClusterGroupRef.current) {
        mapRef.current?.removeLayer(markerClusterGroupRef.current);
        markerClusterGroupRef.current = null;
      }

      // Создаём новую группу кластеров - проверяем доступность плагина
      if (!(L as any).markerClusterGroup) {
        return;
      }

      const markerClusterGroup = (L as any).markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 50,
        spiderfyOnMaxZoom: true,
        animate: true,
        iconCreateFunction: function (cluster: any) {
          const count = cluster.getChildCount();
          return L.divIcon({
            html: `<div class="marker-cluster"><span>${count}</span></div>`,
            className: 'marker-cluster-custom',
            iconSize: [40, 40]
          });
        }
      });

      markersData.forEach((markerData) => {
        // Преобразуем latitude и longitude в числа
        const lat = parseFloat(markerData.latitude as any);
        const lng = parseFloat(markerData.longitude as any);

        // Валидация координат - проверяем что они в правильном диапазоне
        if (!isNaN(lat) && !isNaN(lng) &&
          lat >= -90 && lat <= 90 &&
          lng >= -180 && lng <= 180) {
          const markerCategory = markerData.category || 'other';
          const isHot = (markerData.rating || 0) >= 4.5;
          const isPending = markerData.status === 'pending' || (markerData as any).is_pending || false;

          // === ВАЖНО: СНАЧАЛА объявляем isInRadius ===
          const isInRadius = radiusOn
            ? getDistanceFromLatLonInKm(
              searchRadiusCenterLat, searchRadiusCenterLng,
              markerData.latitude, markerData.longitude
            ) <= radius
            : false;

          // Используем PNG-маркеры из категорий для единого отображения
          // Размер: стандартный 34x44px, или увеличенный для радиуса
          const [iconWidth, iconHeight] = isInRadius ? [44, 58] : [34, 44]; // Пропорционально увеличиваем

          // Получаем путь к PNG-маркеру категории
          const markerIconUrl = getMarkerIconPath(markerCategory);

          // Fallback: если PNG нет, используем HTML иконку с правильным цветом и иконкой
          // Это временно, пока PNG файлы не созданы
          const style = markerCategoryStyles[markerCategory] || markerCategoryStyles.default;
          // Для pending меток используем оранжевый цвет
          const iconColor = isPending ? '#ff9800' : (isInRadius ? themeColor : (getCategoryColor(markerCategory) || style.color));
          const faIconName = getFontAwesomeIconName(markerCategory);

          // Пытаемся использовать PNG, но если не загрузится - fallback на HTML
          const customIcon = new L.Icon({
            iconUrl: markerIconUrl,
            iconSize: [iconWidth, iconHeight],
            iconAnchor: [iconWidth / 2, iconHeight], // Якорь внизу центра
            popupAnchor: [0, -iconHeight],
            className: `marker-category-${markerCategory}${isHot ? ' marker-hot' : ''}${markerCategory === 'user_poi' ? ' marker-user-poi' : ''}${isPending ? ' marker-pending' : ''}`,
          });

          const leafletMarker = L.marker([lat, lng], { icon: customIcon });

          // Проверяем загрузку PNG и делаем fallback на HTML-иконку если PNG нет
          const img = new Image();
          img.onerror = () => {
            // Если PNG не загрузился, используем HTML-иконку с правильным цветом и FontAwesome иконкой
            const divIcon = L.divIcon({
              className: `marker-icon marker-category-${markerCategory}${isHot ? ' marker-hot' : ''}${markerCategory === 'user_poi' ? ' marker-user-poi' : ''}${isPending ? ' marker-pending' : ''}`,
              html: `<div class="marker-base" style="background-color: ${iconColor};"><i class="fas ${faIconName}"></i></div>`,
              iconSize: [iconWidth, iconHeight],
              iconAnchor: [iconWidth / 2, iconHeight],
            });
            leafletMarker.setIcon(divIcon);
          };
          img.src = markerIconUrl;
          (leafletMarker as any).markerData = markerData;

          const popupOptions = {
            className: `custom-marker-popup ${isDarkMode ? 'dark' : 'light'}`,
            autoPan: true,
            autoPanPadding: [50, 50],
            closeButton: false,
            maxWidth: 441,
            maxHeight: 312,
            offset: L.point(0, -10),
          };

          leafletMarker.bindPopup('', popupOptions);

          leafletMarker.on('popupopen', (e: L.PopupEvent) => {
            try {
              // КРИТИЧНО: Проверяем, что карта полностью инициализирована
              if (!mapRef.current) {
                // Откладываем создание попапа до готовности карты
                setTimeout(() => {
                  if (leafletMarker.getPopup() && leafletMarker.isPopupOpen()) {
                    leafletMarker.openPopup();
                  }
                }, 100);
                return;
              }

              // Проверяем, что карта имеет tileLayer (признак готовности)
              let hasTileLayer = false;
              if (mapRef.current && mapRef.current instanceof L.Map) {
                mapRef.current.eachLayer((layer: any) => {
                  if (layer instanceof L.TileLayer) {
                    hasTileLayer = true;
                  }
                });
              }

              if (!hasTileLayer) {
                setTimeout(() => {
                  if (leafletMarker.getPopup() && leafletMarker.isPopupOpen()) {
                    leafletMarker.openPopup();
                  }
                }, 200);
                return;
              }

              const popupElement = e.popup?.getElement();
              if (!popupElement) {
                return;
              }

              const popupContentDiv = popupElement.querySelector('.leaflet-popup-content');
              if (!popupContentDiv) {
                return;
              }

              // Убеждаемся, что контейнер готов для рендеринга
              if (!popupContentDiv.parentElement) {
                return;
              }

              // Дополнительная проверка: убеждаемся, что попап действительно в DOM
              if (!document.body.contains(popupElement)) {
                return;
              }

              // Создаем или получаем root для этого попапа
              let root = activePopupRoots.current[markerData.id];
              if (!root) {
                try {
                  root = createRoot(popupContentDiv);
                  activePopupRoots.current[markerData.id] = root;
                } catch (err) {
                  return;
                }
              }

              const fullMarkerData: MarkerData = markerData;
              const isSelected = !!(selectedMarkerIdForPopup && selectedMarkerIdForPopup === markerData.id);
              const shouldShowSelected = isSelected && isFavorite(markerData) && Array.isArray(selectedMarkerIds) && selectedMarkerIds.includes(markerData.id);

              // Добавляем класс selected к Leaflet попапу только если метка в избранном и отмечена
              if (shouldShowSelected) {
                popupElement.classList.add('selected');
              } else {
                popupElement.classList.remove('selected');
              }

              // Рендерим компонент попапа с обработкой ошибок
              try {
                root.render(
                  <MarkerPopup
                    key={markerData.id}
                    marker={fullMarkerData}
                    onClose={() => {
                      try {
                        if (leafletMarker.getPopup()) {
                          leafletMarker.closePopup();
                        }
                      } catch (err) {
                      }
                    }}
                    onHashtagClick={onHashtagClickFromPopup}
                    onMarkerUpdate={function (): void {
                      throw new Error('Function not implemented.');
                    }}
                    onAddToFavorites={onAddToFavorites}
                    onRemoveFromFavorites={onRemoveFromFavorites}
                    setSelectedMarkerIds={setSelectedMarkerIds}
                    onAddToBlog={onAddToBlog}
                    isFavorite={isFavorite(markerData)}
                    isSelected={shouldShowSelected}
                  />
                );
              } catch (err) {
                // Показываем простое сообщение об ошибке
                popupContentDiv.innerHTML = '<div style="padding: 10px;">Ошибка загрузки попапа</div>';
              }
            } catch (err) {
            }
          });

          leafletMarker.on('popupclose', () => {
            const root = activePopupRoots.current[markerData.id];
            if (root) {
              root.unmount();
              delete activePopupRoots.current[markerData.id];
            }
          });

          // Управление мини-попапом при hover
          leafletMarker.on('mouseover', () => {
            setMiniPopup({
              marker: markerData,
              position: latLngToContainerPoint(L.latLng(Number(markerData.latitude), Number(markerData.longitude)))
            });
          });

          leafletMarker.on('mouseout', () => {
            // Не закрываем сразу - даем время навести на попап
            // Закрытие произойдет через onMouseLeave на контейнере попапа
          });
          leafletMarker.on('click', (e: any) => {
            // Блокируем всплытие события на карту
            e.originalEvent.stopPropagation();
            setMiniPopup(null);
            setSelectedMarkerIdForPopup(markerData.id); // Открываем наш React попап вместо Leaflet
          });

          // --- showHints: если включено, показываем title как tooltip ---
          if (showHints) {
            leafletMarker.bindTooltip(markerData.title, { direction: 'top', offset: [0, -10] });
          }

          // Вместо leafletMarker.addTo(mapRef.current!) делаем:
          markerClusterGroup.addLayer(leafletMarker);
        } else {
          // Skip marker with invalid coordinates
        }
      });

      // === ДОБАВЛЯЕМ МАРКЕРЫ СОБЫТИЙ ===
      // Показываем маркеры событий только при двухоконном режиме и когда событие открыто в детальном просмотре
      const isTwoPanelMode = leftContent && rightContent;
      const shouldShowEventMarkers = isTwoPanelMode && selectedEvent !== null;

      if (shouldShowEventMarkers) {
        openEvents.forEach((event: MockEvent) => {
          const lat = event.latitude;
          const lng = event.longitude;

          // Валидация координат
          if (!isNaN(lat) && !isNaN(lng) &&
            lat >= -90 && lat <= 90 &&
            lng >= -180 && lng <= 180) {

            // Получаем категорию события для цвета и иконки
            const category = getCategoryById(event.categoryId);
            // Преобразуем цвет из Tailwind класса в hex
            const colorMap: { [key: string]: string } = {
              'bg-red-500': '#ef4444',
              'bg-orange-500': '#f97316',
              'bg-sky-500': '#0ea5e9',
              'bg-emerald-500': '#10b981',
              'bg-violet-500': '#8b5cf6',
              'bg-amber-500': '#f59e0b',
              'bg-pink-500': '#ec4899',
              'bg-fuchsia-500': '#d946ef',
              'bg-indigo-500': '#6366f1',
              'bg-lime-500': '#84cc16',
              'bg-cyan-500': '#06b6d4',
              'bg-yellow-400': '#facc15',
              'bg-rose-500': '#f43f5e',
              'bg-purple-600': '#9333ea',
              'bg-purple-500': '#a855f7',
              'bg-orange-400': '#fb923c',
              'bg-teal-500': '#14b8a6',
              'bg-blue-400': '#60a5fa',
              'bg-neutral-800': '#262626'
            };
            const categoryColor = category?.color ? (colorMap[category.color] || '#6b7280') : '#6b7280';

            // Маппинг иконок категорий на Font Awesome иконки
            const categoryIconMap: { [key: string]: string } = {
              'festival': 'fa-bullhorn', // Мегафон для фестивалей
              'concert': 'fa-music', // Музыка для концертов
              'exhibition': 'fa-image', // Изображение для выставок
              'sport': 'fa-trophy', // Трофей для спорта
              'market': 'fa-store', // Магазин для ярмарок
              'holiday': 'fa-gift', // Подарок для праздников
              'fishing': 'fa-fish', // Рыба для рыбалки
              'oktoberfest': 'fa-beer', // Пиво для октоберфеста
              'parade': 'fa-flag', // Флаг для парадов
              'theater': 'fa-theater-masks', // Театральные маски
              'heritage': 'fa-landmark', // Достопримечательность
              'kids': 'fa-child', // Ребенок для детских событий
              'nightlife': 'fa-moon' // Луна для ночной жизни
            };

            // Получаем иконку для категории или используем календарь по умолчанию
            const categoryIcon = categoryIconMap[event.categoryId] || 'fa-calendar';

            // Создаем специальную иконку для события (круглая с иконкой категории)
            const isSelected = selectedEvent?.id === event.id;
            const iconSize = isSelected ? 50 : 40;

            const eventIcon = L.divIcon({
              className: `event-marker-icon ${isSelected ? 'event-marker-selected' : ''}`,
              html: `
            <div class="event-marker-base" style="
              width: ${iconSize}px;
              height: ${iconSize}px;
              background-color: ${categoryColor};
              border: 2px solid #ffffff;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 12px rgba(0,0,0,0.15);
              ${isSelected ? 'animation: eventMarkerPulse 2s ease-in-out infinite;' : ''}
            ">
              <i class="fas ${categoryIcon}" style="color: #ffffff; font-size: ${iconSize * 0.4}px;"></i>
            </div>
          `,
              iconSize: [iconSize, iconSize],
              iconAnchor: [iconSize / 2, iconSize],
              popupAnchor: [0, -iconSize],
            });

            const eventMarker = L.marker([lat, lng], { icon: eventIcon });
            (eventMarker as any).eventData = event;
            (eventMarker as any).isEventMarker = true;

            // Обработчик клика на маркер события
            eventMarker.on('click', (e: any) => {
              e.originalEvent.stopPropagation();
              setSelectedEvent(event);
            });

            // Управление мини-попапом при hover
            eventMarker.on('mouseover', () => {
              setEventMiniPopup({
                event: event,
                position: latLngToContainerPoint(L.latLng(lat, lng))
              });
            });

            eventMarker.on('mouseout', () => {
              // Не закрываем сразу - даем время навести на попап
            });

            eventMarker.on('click', (e: any) => {
              e.originalEvent.stopPropagation();
              setEventMiniPopup(null);
              setSelectedEvent(event);
            });

            markerClusterGroup.addLayer(eventMarker);
          }
        });
      }

      // --- Кастомизация цвета кластера по themeColor ---
      // Добавим CSS для кластера (можно вынести в CSS-файл)
      style = document.createElement('style');
      style.innerHTML = `
      .marker-cluster-custom {
        background: ${themeColor} !important;
        color: #fff !important;
        border: 2px solid #fff;
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        border-radius: 50% !important;   /* <-- делает круг! */
        width: 40px !important;
        height: 40px !important;
        display: flex !important;
        align-items: center;
        justify-content: center;
      }
      .marker-cluster-custom span {
        color: #fff !important;
        font-size: 1.2em;
      }
      
      /* Исправляем скругление углов для всех Leaflet попапов */
      .leaflet-popup-content-wrapper {
        border-radius: 8px !important;
      }
      
      .leaflet-popup-content {
        margin: 0 !important;
        border-radius: 8px !important;
      }
      
      .leaflet-popup-tip {
        border-radius: 2px;
      }
      
      /* Исправляем скругление для выбранных попапов */
      .custom-marker-popup.selected .leaflet-popup-content-wrapper {
        border-radius: 8px !important;
      }
      
      .custom-marker-popup.selected .leaflet-popup-content {
        border-radius: 8px !important;
      }
      
      /* Исправляем скругление для выбранных Leaflet попапов */
      .leaflet-popup.selected .leaflet-popup-content-wrapper {
        border-radius: 8px !important;
      }
      
      /* Стили для маркеров событий */
      .event-marker-base {
        transition: transform 0.2s ease;
      }
      .event-marker-selected .event-marker-base {
        transform: scale(1.1);
      }
      @keyframes eventMarkerPulse {
        0%, 100% {
          transform: scale(1);
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        50% {
          transform: scale(1.1);
          box-shadow: 0 6px 20px rgba(0,0,0,0.25);
        }
      }
      
      .leaflet-popup.selected .leaflet-popup-content {
        border-radius: 8px !important;
        margin: 0 !important;
      }
      
      /* Дополнительно для кастомных попапов в состоянии selected */
      .custom-marker-popup.selected .leaflet-popup-content-wrapper {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
      
      .custom-marker-popup.selected .leaflet-popup-content {
        border-radius: 8px !important;
        margin: 0 !important;
        overflow: hidden !important;
      }
      
      /* Принудительно применяем скругление ко всем элементам попапа */
      .custom-marker-popup .leaflet-popup-content-wrapper,
      .custom-marker-popup .leaflet-popup-content,
      .custom-marker-popup .leaflet-popup-tip {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
      
      /* Дополнительно для всех Leaflet попапов с классом selected */
      .leaflet-popup.selected .leaflet-popup-content-wrapper {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
      
      .leaflet-popup.selected .leaflet-popup-content {
        border-radius: 8px !important;
        margin: 0 !important;
        overflow: hidden !important;
      }
      
      /* Принудительно применяем скругление ко всем элементам всех попапов */
      .leaflet-popup .leaflet-popup-content-wrapper,
      .leaflet-popup .leaflet-popup-content,
      .leaflet-popup .leaflet-popup-tip {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
      
      /* Агрессивно переопределяем все возможные стили Leaflet */
      .leaflet-popup-content-wrapper,
      .leaflet-popup-content,
      .leaflet-popup-tip {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
      
      /* Дополнительно для всех попапов */
      .leaflet-popup * {
        border-radius: 8px !important;
      }
      
      /* Принудительно для всех состояний */
      .leaflet-popup,
      .leaflet-popup.selected,
      .custom-marker-popup,
      .custom-marker-popup.selected {
        border-radius: 8px !important;
      }
      
      .leaflet-popup .leaflet-popup-content-wrapper,
      .leaflet-popup.selected .leaflet-popup-content-wrapper,
      .custom-marker-popup .leaflet-popup-content-wrapper,
      .custom-marker-popup.selected .leaflet-popup-content-wrapper {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
    `;
      document.head.appendChild(style);

      if (mapRef.current) {
        // КРИТИЧНО: Убеждаемся, что карта полностью готова перед добавлением группы кластеров
        // Проверяем наличие tileLayer как признак готовности карты
        let hasTileLayer = false;
        if (mapRef.current && mapRef.current instanceof L.Map) {
          mapRef.current.eachLayer((layer: any) => {
            if (layer instanceof L.TileLayer) {
              hasTileLayer = true;
            }
          });
        }

        if (!hasTileLayer) {
          // Откладываем добавление группы кластеров до готовности карты
          setTimeout(() => {
            if (mapRef.current && !markerClusterGroupRef.current) {
              markerClusterGroup.addTo(mapRef.current);
              markerClusterGroupRef.current = markerClusterGroup;
            }
          }, 100);
        } else {
          markerClusterGroup.addTo(mapRef.current);
          markerClusterGroupRef.current = markerClusterGroup;
        }
      }
    };

    // Вызываем функцию инициализации синхронно
    initLeafletForMarkers();

    // Дополнительно применяем стили с высоким приоритетом
    highPriorityStyle = document.createElement('style');
    highPriorityStyle.setAttribute('data-high-priority', 'true');
    highPriorityStyle.innerHTML = `
      /* Высокий приоритет для скругления углов */
      .leaflet-popup-content-wrapper,
      .leaflet-popup-content,
      .leaflet-popup-tip {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
      
      .custom-marker-popup .leaflet-popup-content-wrapper,
      .custom-marker-popup .leaflet-popup-content,
      .custom-marker-popup .leaflet-popup-tip {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
      
      .custom-marker-popup.selected .leaflet-popup-content-wrapper,
      .custom-marker-popup.selected .leaflet-popup-content,
      .custom-marker-popup.selected .leaflet-popup-tip {
        border-radius: 8px !important;
        overflow: hidden !important;
      }
    `;
    document.head.appendChild(highPriorityStyle);

    // Очистка стилей при размонтировании/перерисовке
    return () => {
      if (style && document.head.contains(style)) {
        document.head.removeChild(style);
      }
      if (highPriorityStyle && document.head.contains(highPriorityStyle)) {
        document.head.removeChild(highPriorityStyle);
      }
    };
  }, [markersData, isDarkMode, filters, searchRadiusCenter, mapSettings, openEvents, selectedEvent, leftContent, rightContent]);

  // Центрирование карты на выбранное событие
  useEffect(() => {
    if (!mapRef.current || !selectedEvent) return;

    // Проверяем, что у события есть валидные координаты
    if (selectedEvent.latitude == null || selectedEvent.longitude == null ||
      isNaN(selectedEvent.latitude) || isNaN(selectedEvent.longitude)) {
      return;
    }

    const lat = selectedEvent.latitude;
    const lng = selectedEvent.longitude;

    // Проверяем валидность координат
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return;
    }

    // Центрируем карту на событие с плавной анимацией
    try {
      mapRef.current.setView([lat, lng], 14, {
        animate: true,
        duration: 0.5
      });
    } catch (error) {
      console.warn('Ошибка центрирования карты на событие:', error);
    }
  }, [selectedEvent]);

  // useEffect для отрисовки загруженного маршрута
  useEffect(() => {
    if (!mapRef.current || !routeData) return;

    // Удаляем старые маршрутные элементы
    if (mapRef.current && mapRef.current instanceof L.Map) {
      mapRef.current.eachLayer((layer: L.Layer) => {
        if ((layer as any).isRouteLayer) {
          mapRef.current?.removeLayer(layer);
        }
      });
    }

    // Создаем пунктирную линию маршрута (или из маркеров, если полилинии нет)
    let routePolyline: L.Polyline | null = null;
    let allLatLngs: L.LatLng[] = [];

    const hasPolyline = routeData.polyline && Array.isArray(routeData.polyline) && routeData.polyline.length > 1;
    if (hasPolyline) {
      // Проверяем, что все координаты валидны
      const validPolyline = routeData.polyline.filter(point =>
        Array.isArray(point) && point.length === 2 &&
        typeof point[0] === 'number' && typeof point[1] === 'number' &&
        !isNaN(point[0]) && !isNaN(point[1])
      );

      if (validPolyline.length < 2) {
        // Invalid polyline data
      } else {
        routePolyline = L.polyline(validPolyline, {
          color: '#ff3b3b',
          weight: 4,
          opacity: 0.9,
          dashArray: '12, 12', // Пунктирная линия
          className: 'route-polyline'
        });

        if (routePolyline) {
          (routePolyline as any).isRouteLayer = true;
          routePolyline.addTo(mapRef.current);
        }

        allLatLngs = validPolyline.map(([lat, lng]) => L.latLng(lat, lng));
      }
    }

    // Фолбэк: если полилинии нет, строим её из маркеров маршрута
    if (!routePolyline && routeData.markers && Array.isArray(routeData.markers) && routeData.markers.length > 1) {
      const fallback = routeData.markers
        .map((m: any) => [Number(m.latitude), Number(m.longitude)] as [number, number])
        .filter(([lat, lng]) => !isNaN(lat) && !isNaN(lng));
      if (fallback.length > 1) {
        routePolyline = L.polyline(fallback, {
          color: '#ff3b3b',
          weight: 4,
          opacity: 0.9,
          dashArray: '12, 12',
          className: 'route-polyline'
        });
        if (routePolyline) {
          (routePolyline as any).isRouteLayer = true;
          routePolyline.addTo(mapRef.current);
        }
        allLatLngs = fallback.map(([lat, lng]) => L.latLng(lat, lng));
      }
    }

    // Добавляем стили для маршрутной линии (анимация пунктира)
    const routeStyle = document.createElement('style');
    routeStyle.innerHTML = `
      .route-polyline {
        stroke-dasharray: 12, 12 !important;
        animation: route-dash 2s linear infinite;
      }
      @keyframes route-dash {
        0% { stroke-dashoffset: 0; }
        100% { stroke-dashoffset: 24; }
      }
    `;
    document.head.appendChild(routeStyle);

    // Создаем специальные маркеры маршрута
    if (routeData.markers && Array.isArray(routeData.markers)) {
      routeData.markers.forEach((marker: any, index: number) => {
        if (!marker || typeof marker !== 'object') return;

        const lat = parseFloat(marker.latitude);
        const lng = parseFloat(marker.longitude);

        if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
          // Создаем специальную иконку для маршрутных меток
          const routeIcon = L.divIcon({
            className: 'route-marker-icon',
            html: `
            <div class="route-marker-base">
              <div class="route-marker-number">${index + 1}</div>
              <div class="route-marker-icon-inner">
                <i class="fas fa-route"></i>
              </div>
            </div>
          `,
            iconSize: [40, 40],
            iconAnchor: [20, 40]
          });

          const routeMarker = L.marker([lat, lng], { icon: routeIcon });
          (routeMarker as any).isRouteLayer = true;
          (routeMarker as any).markerData = marker;

          if (mapRef.current) {
            routeMarker.addTo(mapRef.current);
          }

          // Добавляем tooltip с информацией о маршруте
          routeMarker.bindTooltip(`
          <div class="route-tooltip">
            <strong>${marker.title}</strong><br>
            <small>Точка ${index + 1} маршрута "${routeData.title}"</small>
          </div>
        `, {
            direction: 'top',
            offset: [0, -10],
            className: 'route-marker-tooltip'
          });
        }
      });
    }

    // Центрируем карту на маршруте/маркерах
    if (mapRef.current && allLatLngs.length > 0) {
      const bounds = L.latLngBounds(allLatLngs);
      mapRef.current.fitBounds(bounds, { padding: [60, 60] });
    }

    // Адаптивная толщина пунктира в зависимости от зума
    let zoomHandler: any;
    if (mapRef.current && routePolyline) {
      const updateStyle = () => {
        const z = mapRef.current!.getZoom();
        // Толще при дальнем масштабе, тоньше при приближении
        const weight = z <= 5 ? 8 : z <= 8 ? 6 : z <= 12 ? 5 : 4;
        routePolyline!.setStyle({ weight });
      };
      updateStyle();
      zoomHandler = () => updateStyle();
      mapRef.current.on('zoomend', zoomHandler);
    }

    // Добавляем стили для маршрутных элементов
    const routeStyles = document.createElement('style');
    routeStyles.innerHTML = `
      .route-marker-icon {
        background: transparent !important;
        border: none !important;
      }
      .route-marker-base {
        position: relative;
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, #ff6b35, #f7931e);
        border-radius: 50%;
        border: 3px solid #fff;
        box-shadow: 0 4px 12px rgba(255, 107, 53, 0.4);
        display: flex;
        align-items: center;
        justify-content: center;
        animation: route-pulse 2s ease-in-out infinite;
      }
      .route-marker-number {
        position: absolute;
        top: -8px;
        right: -8px;
        background: #fff;
        color: #ff6b35;
        border-radius: 50%;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: bold;
        border: 2px solid #ff6b35;
      }
      .route-marker-icon-inner {
        color: #fff;
        font-size: 16px;
      }
      @keyframes route-pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.1); }
      }
      .route-tooltip {
        background: #ff6b35 !important;
        color: #fff !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 8px 12px !important;
        font-size: 14px !important;
      }
    `;
    document.head.appendChild(routeStyles);

    return () => {
      // Очистка при размонтировании
      if (mapRef.current && mapRef.current instanceof L.Map) {
        mapRef.current.eachLayer((layer: L.Layer) => {
          if ((layer as any).isRouteLayer) {
            mapRef.current?.removeLayer(layer);
          }
        });
        if (zoomHandler) {
          mapRef.current.off('zoomend', zoomHandler);
        }
      }
      // Удаляем добавленные стили
      const addedStyles = document.querySelectorAll('style');
      addedStyles.forEach(style => {
        if (style.innerHTML.includes('route-marker') || style.innerHTML.includes('route-polyline')) {
          document.head.removeChild(style);
        }
      });
    };
  }, [routeData]);

  // useEffect для отрисовки запрещённых зон
  useEffect(() => {
    if (!mapRef.current) return;

    // Удаляем старые полигоны зон
    if (mapRef.current && mapRef.current instanceof L.Map) {
      mapRef.current.eachLayer((layer: L.Layer) => {
        if (layer instanceof L.Polygon && (layer as any).isZoneLayer) {
          mapRef.current?.removeLayer(layer);
        }
      });
    }

    // Добавляем новые полигоны зон
    zones.forEach(zone => {
      const color = (zone.severity === 'critical') ? '#EF4444' :
        (zone.severity === 'warning') ? '#F59E0B' : '#FB923C';

      zone.polygons.forEach(ring => {
        const latLngs = ring.map(([lng, lat]) => [lat, lng] as [number, number]);
        const polygon = L.polygon(latLngs, {
          color: color,
          fillColor: color,
          fillOpacity: 0.2,
          weight: 2,
        });

        // Добавляем метку для идентификации
        (polygon as any).isZoneLayer = true;

        // Добавляем popup с информацией о зоне
        polygon.bindPopup(`
          <div style="font-family: system-ui;">
            <strong>${zone.name || zone.type || 'Запрещённая зона'}</strong><br/>
            <span style="color: ${color};">●</span> ${zone.severity === 'critical' ? 'Критическая зона' :
            zone.severity === 'warning' ? 'Предупреждение' : 'Ограниченная зона'}
          </div>
        `);

        polygon.addTo(mapRef.current!);
      });
    });
  }, [zones]);

  useEffect(() => {
    if (flyToCoordinates && mapRef.current) {
      mapRef.current.flyTo(flyToCoordinates, mapRef.current.getZoom(), {
        animate: true,
        duration: 1.2,
      });
    }
  }, [flyToCoordinates]);

  useEffect(() => {
    if (!mapRef.current || !markerClusterGroupRef.current) return;

    // Когда мы открываем React-попап по id, закроем все Leaflet-попапы
    if (selectedMarkerIdForPopup) {
      try {
        markerClusterGroupRef.current.eachLayer((layer: any) => {
          try {
            if (layer && typeof layer.closePopup === 'function') {
              layer.closePopup();
            }
          } catch (e) { }
        });
      } catch (e) { }
    }
  }, [selectedMarkerIdForPopup, markersData]);

  // Обновляем класс selected для всех открытых попапов при изменении selectedMarkerIdForPopup
  useEffect(() => {
    if (!markerClusterGroupRef.current) return;
    markerClusterGroupRef.current.eachLayer((layer: any) => {
      try {
        if (layer.getPopup && layer.getPopup()) {
          const popupElement = layer.getPopup().getElement();
          if (!popupElement) return;
          const markerId = layer.markerData?.id;
          const markerObj = markersData.find((m: any) => String(m.id) === String(markerId));
          const markerIsFav = markerObj ? isFavorite(markerObj) : false;
          const shouldShowSelected = markerId && selectedMarkerIdForPopup === markerId && markerIsFav && Array.isArray(selectedMarkerIds) && selectedMarkerIds.includes(markerId);
          if (shouldShowSelected) popupElement.classList.add('selected'); else popupElement.classList.remove('selected');
        }
      } catch (e) { }
    });
  }, [selectedMarkerIdForPopup, markersData, selectedMarkerIds]);

  // Если пользователь отмечает метку в панели избранного (selectedMarkerIds),
  // закрываем Leaflet-попапы для этих меток чтобы не осталось дублей.
  useEffect(() => {
    if (!markerClusterGroupRef.current) return;
    if (!Array.isArray(selectedMarkerIds) || selectedMarkerIds.length === 0) return;
    try {
      selectedMarkerIds.forEach((id: string) => {
        markerClusterGroupRef.current.eachLayer((layer: any) => {
          try {
            if (layer.markerData && String(layer.markerData.id) === String(id) && typeof layer.closePopup === 'function') {
              layer.closePopup();
            }
          } catch (e) { }
        });
      });
    } catch (e) { }
  }, [selectedMarkerIds, markersData]);

  // Радиус поиска — используем themeColor
  useEffect(() => {
    if (!mapRef.current) return;
    let radiusCircle: L.Circle | null = null;

    if (filters.radiusOn) {
      radiusCircle = L.circle(searchRadiusCenter, {
        radius: filters.radius * 1000,
        color: mapSettings.themeColor, // Используем themeColor
        fillColor: mapSettings.themeColor,
        fillOpacity: 0.15,
        weight: 2,
        interactive: true,
      }).addTo(mapRef.current);

      // Позволяем перетаскивать круг
      if (radiusCircle) {
        radiusCircle.on('mousedown', function (_) {
          mapRef.current!.dragging.disable();
          function onMove(ev: any) {
            if (radiusCircle) {
              radiusCircle.setLatLng(ev.latlng);
            }
          }
          function onUp(ev: any) {
            onSearchRadiusCenterChange([ev.latlng.lat, ev.latlng.lng]);
            mapRef.current!.off('mousemove', onMove);
            mapRef.current!.off('mouseup', onUp);
            mapRef.current!.dragging.enable();
          }
          mapRef.current!.on('mousemove', onMove);
          mapRef.current!.on('mouseup', onUp);
        });
      }
    }

    return () => {
      if (radiusCircle) {
        radiusCircle.remove();
      }
    };
  }, [filters.radiusOn, filters.radius, searchRadiusCenter, mapSettings.themeColor]);

  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    const closeMiniPopup = () => {
      setMiniPopup(null);
      setEventMiniPopup(null);
    };

    map.on('movestart', closeMiniPopup);
    map.on('zoomstart', closeMiniPopup);

    return () => {
      map.off('movestart', closeMiniPopup);
      map.off('zoomstart', closeMiniPopup);
    };
  }, []);

  useEffect(() => {
    if (miniPopup?.marker?.id) {
      lastMiniPopupMarkerId.current = miniPopup.marker.id;
    }
  }, [miniPopup]);

  function latLngToContainerPoint(latlng: L.LatLng): { x: number; y: number } {
    if (!mapRef.current) return { x: 0, y: 0 };
    const point = mapRef.current.latLngToContainerPoint(latlng);
    return { x: point.x, y: point.y };
  }

  const mapContent = (
    <MapContainer>
      {isLoading && (
        <div style={{ position: 'absolute', left: '50%', top: '50%', zIndex: 2000, transform: 'translate(-50%, -50%)' }}>
          <CircularProgressBar value={progress} size={90} />
        </div>
      )}
      <GlobalLeafletPopupStyles />
      {/* Блок отладки удален */}
      <MapWrapper id="map" className="facade-map-root" ref={mapContainerRef} style={mapStyle}>
        {/* Кнопка настроек (слева) */}
        {/* Кнопка легенды удалена - теперь в MapActionButtons */}
        {/* Кнопки избранного и добавления метки удалены - теперь в MapActionButtons */}
        {/* Стеклянный блок с информацией о культуре меток - над меткой */}
        {coordsForNewMarker && showCultureMessage && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, calc(-50% - 20vh - 60px))',
              zIndex: 2001,
              maxWidth: '220px',
              width: '220px',
            }}
            className="culture-info-panel"
          >
            <GlassPanel
              isOpen={true}
              onClose={() => { }}
              position="center"
              width="220px"
              closeOnOverlayClick={false}
              showCloseButton={false}
              className="culture-info-glass"
            >
              <div style={{
                padding: '8px 12px',
                textAlign: 'center',
                background: 'linear-gradient(135deg, rgba(232, 245, 232, 0.9), rgba(240, 248, 240, 0.9))',
                backdropFilter: 'blur(10px) saturate(180%)',
                WebkitBackdropFilter: 'blur(10px) saturate(180%)',
                border: '1px solid rgba(195, 230, 195, 0.5)',
                borderRadius: '12px',
                color: '#2d5a2d',
                fontSize: '11px',
                lineHeight: '1.4',
              }}>
                <div style={{ fontWeight: 600, marginBottom: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  🎯 Культура меток
                </div>
                <div style={{ opacity: 0.9 }}>
                  Добавляйте места с уважением к реальности. Название должно быть достоверным и понятным для всех путешественников.
                </div>
              </div>
            </GlassPanel>
          </div>
        )}

        {coordsForNewMarker && (
          <ElegantAccordionForm
            coords={coordsForNewMarker}
            showCultureMessage={false}
            onSubmit={async (data: any) => {
              // Удаляем временную метку при успешном добавлении
              if (mapRef.current && tempMarkerRef.current) {
                mapRef.current.removeLayer(tempMarkerRef.current);
                setTempMarker(null);
              }
              // Добавляем координаты к данным формы
              const markerDataWithCoords = {
                ...data,
                // coordsForNewMarker хранит [lat, lng]
                latitude: coordsForNewMarker![0],
                longitude: coordsForNewMarker![1]
              };
              // Добавляем метку через API
              await handleAddMarker(markerDataWithCoords);
              setCoordsForNewMarker(null);
              setDiscoveredPlace(null);
            }}
            onCancel={() => {
              // Удаляем временную метку при отмене
              if (mapRef.current && tempMarkerRef.current) {
                mapRef.current.removeLayer(tempMarkerRef.current);
                setTempMarker(null);
              }
              setCoordsForNewMarker(null);
              setDiscoveredPlace(null);
              setShowCultureMessage(true); // Сбрасываем для следующего раза
            }}
            discoveredPlace={discoveredPlace}
            onCultureMessageClose={() => setShowCultureMessage(false)}
          />
        )}
        {/* Стандартный попап */}
        {selectedMarkerIdForPopup && (() => {
          const marker = markersData.find(m => m.id === selectedMarkerIdForPopup);
          if (!marker) return null;

          const markerPosition = latLngToContainerPoint(L.latLng(Number(marker.latitude), Number(marker.longitude)));

          return (
            <div
              key={`popup-${selectedMarkerIdForPopup}`}
              style={{
                position: 'absolute',
                left: markerPosition.x,
                top: markerPosition.y,
                transform: 'translate(-50%, -100%)',
                zIndex: 1300, // Увеличиваем z-index для отображения поверх мини-попапов
                width: '205px', // Фиксированная ширина как в Map.styles.ts
                height: '285px', // Фиксированная высота как в Map.styles.ts
              }}
            >
              <MarkerPopup
                marker={marker}
                onClose={() => setSelectedMarkerIdForPopup(null)}
                onHashtagClick={onHashtagClickFromPopup}
                onMarkerUpdate={(updatedMarker) => {
                  // Если нужно обновить маркер — используйте обновление в родителе, либо обновите markers проп
                }}
                onAddToFavorites={onAddToFavorites}
                isFavorite={isFavorite(marker)}
                isSelected={Boolean(isFavorite(marker) && Array.isArray(selectedMarkerIds) && selectedMarkerIds.includes(marker.id))} // Показываем выделение только для избранных с активным чекбоксом
              />
            </div>
          );
        })()}

        {/* Мини-попап для событий */}
        {eventMiniPopup && eventMiniPopup.position && (
          <div
            style={{
              position: 'absolute',
              left: eventMiniPopup.position.x,
              top: eventMiniPopup.position.y,
              transform: 'translate(-50%, -100%)',
              marginBottom: '10px',
              zIndex: 9999,
              pointerEvents: 'auto'
            }}
            onMouseEnter={() => {
              // Оставляем попап открытым при наведении
            }}
            onMouseLeave={() => {
              setEventMiniPopup(null);
            }}
          >
            <EventMiniPopup
              event={eventMiniPopup.event}
              onOpenFull={() => {
                setEventMiniPopup(null);
                setSelectedEvent(eventMiniPopup.event);
              }}
              isSelected={selectedEvent?.id === eventMiniPopup.event.id}
              showGoButton={true} // Показываем кнопку "Перейти" на map.tsx
            />
          </div>
        )}

        {mapMessage && <MapMessage>{mapMessage}</MapMessage>}

        {/* Индикатор поиска места */}
        {isDiscoveringPlace && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 1000,
            background: 'rgba(255, 255, 255, 0.95)',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
            minWidth: '200px'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '4px solid #e2e8f0',
              borderTop: '4px solid #4299e1',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
            <div style={{
              color: '#2d3748',
              fontSize: '16px',
              fontWeight: '600',
              textAlign: 'center'
            }}>
              🔍 Ищем место...
            </div>
            <div style={{
              color: '#718096',
              fontSize: '14px',
              textAlign: 'center'
            }}>
              Проверяем базы данных и геокодеры
            </div>
            <style>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        )}

        {/* Модальное окно подтверждения места удалено - теперь используется интегрированная форма */}
      </MapWrapper>
      {isLoading && (
        <LoadingOverlay>
          <div className="loading-content">
            <div className="spinner" />
            <p>{t('map.loading')}</p>
          </div>
        </LoadingOverlay>
      )}
      {error && (
        <ErrorMessage>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            {t('map.error.retry')}
          </button>
        </ErrorMessage>
      )}
      {legendOpen && (
        <MapLegend
          onClose={() => {
            if (onLegendOpenChange) {
              onLegendOpenChange(false);
            } else {
              setLegendOpen(false);
            }
          }}
          mapSettings={mapSettings}
        />
      )}
      {/* Мини-попап для событий */}
      {eventMiniPopup && eventMiniPopup.position && (
        <div
          style={{
            position: 'absolute',
            left: eventMiniPopup.position.x,
            top: eventMiniPopup.position.y,
            transform: 'translate(-50%, -100%)',
            marginBottom: '10px',
            zIndex: 9999,
            pointerEvents: 'auto'
          }}
          onMouseEnter={() => {
            // Оставляем попап открытым при наведении
          }}
          onMouseLeave={() => {
            setEventMiniPopup(null);
          }}
        >
          <EventMiniPopup
            event={eventMiniPopup.event}
            onOpenFull={() => {
              setEventMiniPopup(null);
              setSelectedEvent(eventMiniPopup.event);
            }}
            isSelected={selectedEvent?.id === eventMiniPopup.event.id}
            showGoButton={true} // Показываем кнопку "Перейти" на map.tsx
          />
        </div>
      )}

      {miniPopup && (
        <div
          style={{
            position: 'absolute',
            left: miniPopup.position.x,
            top: miniPopup.position.y,
            zIndex: 1200,
            transform: 'translate(-50%, -100%)',
          }}
          onMouseEnter={() => {
            // Не закрываем попап при наведении на него
          }}
          onMouseLeave={() => {
            // Закрываем попап только когда мышь покидает область попапа
            setMiniPopup(null);
          }}
        >
          <MiniMarkerPopup
            marker={miniPopup.marker}
            onOpenFull={() => {
              // Используем напрямую id маркера из miniPopup, чтобы избежать гонки состояний
              const markerId = miniPopup?.marker?.id;
              setMiniPopup(null);
              if (markerId) {
                // Закрываем все Leaflet попапы и открываем React-попап через id
                setSelectedMarkerIdForPopup(markerId);
              }
            }}
            isSelected={false} // Мини-попап при hover всегда с белой рамкой
          />
        </div>
      )}
      {/* Рендерим MiniMarkerPopup для всех избранных меток с галочками */}
      {selectedMarkerIds?.map((markerId: string) => {
        const marker = markersData.find(m => m.id === markerId) || markers?.find(m => m.id === markerId);
        if (!marker) return null;

        // Не показываем мини-попап если:
        // 1. Открыт стандартный попап для этой метки
        // 2. Есть активный hover на этой метке
        if (selectedMarkerIdForPopup === markerId ||
          (miniPopup && miniPopup.marker.id === markerId)) {
          return null;
        }

        return (
          <div
            key={`selected-${markerId}`}
            style={{
              position: 'absolute',
              left: latLngToContainerPoint(L.latLng(Number(marker.latitude), Number(marker.longitude))).x,
              top: latLngToContainerPoint(L.latLng(Number(marker.latitude), Number(marker.longitude))).y,
              zIndex: 1199,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <MiniMarkerPopup
              marker={marker}
              onOpenFull={() => {
                setMiniPopup(null);
                setSelectedMarkerIdForPopup(markerId); // Открываем наш React попап
              }}
              isSelected={true}
            />
          </div>
        );
      })}

      {/* Убираем старый код с selectedMarkerIdForPopup для мини-попапов */}
    </MapContainer>
  );

  if (portalEl) {
    return createPortal(mapContent, portalEl);
  }

  return mapContent;
}

// --- Оставляем showTraffic и showBikeLanes как неактивные (заглушки) ---
// Можно добавить в MapLegend или отдельный блок: "Дорожное движение и велодорожки появятся позже"

export default Map;