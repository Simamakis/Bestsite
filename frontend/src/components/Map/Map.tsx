import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../contexts/ThemeContext';
import { useMapStyle } from '../../hooks/useMapStyle';
import { MapContainer, MapWrapper, LoadingOverlay, ErrorMessage, LegendButton } from './Map.styles';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import MarkerPopup from './MarkerPopup';
import AddMarkerButton from './AddMarkerButton';
import { MarkerData } from '../../types/marker';
import styled from 'styled-components';
import { markerService } from '../../services/markerService';
import MapLegend from './MapLegend';
import { ContentSource } from '../../types';

const markerCategoryStyles: { [key: string]: { color: string; icon: string; user?: boolean } } = {
  attraction:    { color: '#3498db', icon: 'fa-map-marker-alt' },
  restaurant:    { color: '#e74c3c', icon: 'fa-utensils' },
  hotel:         { color: '#8e44ad', icon: 'fa-hotel' },
  nature:        { color: '#27ae60', icon: 'fa-tree' },
  culture:       { color: '#f1c40f', icon: 'fa-landmark' },
  entertainment: { color: '#f39c12', icon: 'fa-masks-theater' },
  transport:     { color: '#16a085', icon: 'fa-bus' },
  service:       { color: '#34495e', icon: 'fa-concierge-bell' },
  other:         { color: '#7f8c8d', icon: 'fa-question' },
  event:         { color: '#9b59b6', icon: 'fa-calendar-alt' },
  blog:          { color: '#2ecc71', icon: 'fa-pen-nib' },
  route:         { color: '#f39c12', icon: 'fa-route' },
  chat:          { color: '#1abc9c', icon: 'fa-comment-dots' },
  user_poi:      { color: '#e67e22', icon: 'fa-map-pin', user: true },
  default:       { color: '#7f8c8d', icon: 'fa-map-marker-alt' }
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
}

// Исправляем проблему с иконками Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});


const Map: React.FC<MapProps> = ({ center, zoom, markers, onMapClick, onHashtagClickFromPopup }) => {
  const { t } = useTranslation();
  const { isDarkMode } = useTheme();
  const mapRef = useRef<L.Map | null>(null);
  const activePopupRoots = useRef<Record<string, Root>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mapStyle = useMapStyle();
  const [markersData, setMarkersData] = useState<MarkerData[]>([]);

  const [isAddingMarkerMode, setIsAddingMarkerMode] = useState(false);
  const [coordsForNewMarker, setCoordsForNewMarker] = useState<[number, number] | null>(null);
  const [tempMarker, setTempMarker] = useState<L.Marker | null>(null);
  const [mapMessage, setMapMessage] = useState<string | null>(null);

  // Используем useRef для получения актуальных значений состояния внутри обработчика событий Leaflet
  const isAddingMarkerModeRef = useRef(isAddingMarkerMode);
  const tempMarkerRef = useRef(tempMarker);

  const markerClusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);

  const [legendOpen, setLegendOpen] = useState(false);

  const [] = useState<string | null>(null);

  useEffect(() => {
    isAddingMarkerModeRef.current = isAddingMarkerMode;
  }, [isAddingMarkerMode]);

  useEffect(() => {
    tempMarkerRef.current = tempMarker;
  }, [tempMarker]);

  useEffect(() => {
    setMarkersData(markers);
  }, [markers]);

  // useEffect для ИНИЦИАЛИЗАЦИИ КАРТЫ (выполняется строго один раз при монтировании)
  useEffect(() => {
    // Эта проверка должна быть излишней, если зависимость пуста,
    // но оставляем на всякий случай для дополнительной надежности
    if (mapRef.current) {
      console.log('Map already initialized, skipping re-initialization.');
      return;
    }

    const initMapAndLoadMarkers = async () => {
      setIsLoading(true);
      setError(null);
      try {
        console.log('Initializing map for the first time...');
        const map = L.map('map', {
          center,
          zoom,
          zoomControl: false,
          attributionControl: true,
          preferCanvas: true,
        });

        console.log('Adding tile layer...');
        L.tileLayer(
          isDarkMode
            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
            : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            attribution: isDarkMode
              ? '© OpenStreetMap contributors, © CARTO'
              : '© OpenStreetMap contributors',
            maxZoom: 19,
            subdomains: 'abc',
          }
        ).addTo(map);

        console.log('Adding controls...');
        L.control.zoom({
          position: 'bottomright',
        }).addTo(map);

        mapRef.current = map;

        // Обработчик клика по карте для режима добавления метки
        map.on('click', (e: L.LeafletMouseEvent) => {
          console.log('Map clicked at:', e.latlng);
          if (isAddingMarkerModeRef.current) {
            console.log('In adding marker mode. Attempting to place temp marker.');
            if (tempMarkerRef.current) {
              console.log('Removing existing temporary marker.');
              map.removeLayer(tempMarkerRef.current);
            }

            const tempIcon = L.divIcon({
              className: 'temp-marker-icon',
              html: '<div style="background-color: red; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white;"></div>',
              iconSize: [20, 20],
              iconAnchor: [10, 10],
            });

            const newTempMarker = L.marker(e.latlng, { icon: tempIcon }).addTo(map);
            setTempMarker(newTempMarker);
            console.log('Temporary marker placed:', newTempMarker);

            newTempMarker.on('click', () => {
              console.log('Temporary marker clicked.');
              setCoordsForNewMarker([e.latlng.lat, e.latlng.lng]);
              if (mapRef.current && newTempMarker) {
                console.log('Removing temporary marker and opening form.');
                mapRef.current.removeLayer(newTempMarker);
                setTempMarker(null);
              }
            });

            setIsAddingMarkerMode(false);
            setMapMessage(null);
          }
          if (onMapClick) {
            onMapClick([e.latlng.lat, e.latlng.lng]);
          }
        });

        // --- Загрузка маркеров после инициализации карты ---
        // REMOVED: markerService.getAllMarkers() is now handled in MapPage.tsx
        // const fetchedMarkers = await markerService.getAllMarkers();
        // setMarkersData(fetchedMarkers);
        // console.log('Маркеры успешно загружены:', fetchedMarkers);
        // --------------------------------------------------

        console.log('Map initialization complete');
        setIsLoading(false);
      } catch (err) {
        console.error('Error initializing map or loading markers:', err);
        setError(t('map.error.initialization')); // Можно добавить t('map.error.load_markers')
        setIsLoading(false);
      }
    };

    initMapAndLoadMarkers();

    return () => {
      if (mapRef.current) {
        console.log('Cleaning up map instance on component unmount...');
        Object.values(activePopupRoots.current).forEach((root) => {
          try {
            root.unmount();
          } catch (err) {
            console.error('Error unmounting root:', err);
          }
        });
        activePopupRoots.current = {};

        if (tempMarkerRef.current) {
          console.log('Removing temporary marker during cleanup.');
          mapRef.current.removeLayer(tempMarkerRef.current);
          tempMarkerRef.current = null;
        }

        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []); // MODIFIED: Removed `markersData` from dependencies as it's not loaded here anymore

  // useEffect для обработки изменений center и zoom из пропсов
  useEffect(() => {
    if (mapRef.current) {
      // Проверяем, изменились ли координаты или зум, прежде чем вызывать setView
      const currentCenter = mapRef.current.getCenter();
      const currentZoom = mapRef.current.getZoom();
      if (currentCenter.lat !== center[0] || currentCenter.lng !== center[1] || currentZoom !== zoom) {
        console.log('Updating map view due to prop changes:', center, zoom);
        mapRef.current.setView(center, zoom);
      }
    }
  }, [center, zoom]); // Зависит от пропсов center и zoom

  // useEffect для РЕНДЕРИНГА МАРКЕРОВ (реагирует на изменения markersData)
  useEffect(() => {
    if (!mapRef.current) return;

    mapRef.current.eachLayer((layer: L.Layer) => {
      if (layer instanceof L.Marker && layer !== tempMarkerRef.current) { // Используем ref
        mapRef.current?.removeLayer(layer);
      }
    });

    // --- КЛАСТЕРИЗАЦИЯ ---
    // Удаляем старую группу кластеров, если есть
    if (markerClusterGroupRef.current) {
      mapRef.current.removeLayer(markerClusterGroupRef.current);
      markerClusterGroupRef.current = null;
    }

    // Создаём новую группу кластеров
    const markerClusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 50,
      spiderfyOnMaxZoom: true,
      animate: true,
      iconCreateFunction: function (cluster) {
        const count = cluster.getChildCount();
        return L.divIcon({
          html: `<div class="marker-cluster"><span>${count}</span></div>`,
          className: 'marker-cluster-custom',
          iconSize: [40, 40]
        });
      }
    });

    markersData.forEach(markerData => {
      // Преобразуем latitude и longitude в числа
      const lat = parseFloat(markerData.latitude as any); // Используем as any, так как TypeORM возвращает string
      const lng = parseFloat(markerData.longitude as any); // Используем as any, так как TypeORM возвращает string

      if (!isNaN(lat) && !isNaN(lng)) { // Проверяем, что это валидные числа
        // ADDED/MODIFIED: Custom icon based on category and popularity
        const markerCategory = markerData.category || 'default';
        const isHot = (markerData.rating || 0) >= 4.5; // Example: hot if rating >= 4.5. You might use markerData.is_hot if available.

        const style = markerCategoryStyles[markerCategory] || markerCategoryStyles.default;

        let iconHtml = `<i class="fas ${style.icon}"></i>`;
        let iconColor = style.color;
        let iconClass = `marker-icon marker-category-${markerCategory}`;
        if (style.user) iconClass += ' marker-user-poi';

        if (isHot) {
          iconClass += ' marker-hot';
        }

        const iconSize: [number, number] = isHot ? [40, 40] : [30, 30];

        const customIcon = L.divIcon({
          className: iconClass,
          html: `<div class="marker-base" style="background-color: ${iconColor};">${iconHtml}</div>`,
          iconSize: iconSize,
          iconAnchor: [iconSize[0] / 2, iconSize[1]],
        });

        const leafletMarker = L.marker([lat, lng], { icon: customIcon }).addTo(mapRef.current!);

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
          const popupContentDiv = e.popup.getElement()?.querySelector('.leaflet-popup-content');
          if (popupContentDiv) {
              const root = activePopupRoots.current[markerData.id] || createRoot(popupContentDiv);
              activePopupRoots.current[markerData.id] = root;

              const fullMarkerData: MarkerData = markerData;

              root.render(
                <MarkerPopup
                  marker={fullMarkerData}
                  onClose={() => {
                    if (leafletMarker.getPopup()) {
                      leafletMarker.closePopup();
                    }
                  } }
                  onHashtagClick={onHashtagClickFromPopup} onMarkerUpdate={function (): void {
                    throw new Error('Function not implemented.');
                  } }                />
              );
          }
        });

        leafletMarker.on('popupclose', () => {
          const root = activePopupRoots.current[markerData.id];
          if (root) {
            root.unmount();
            delete activePopupRoots.current[markerData.id];
          }
        });

        // Вместо leafletMarker.addTo(mapRef.current!) делаем:
        markerClusterGroup.addLayer(leafletMarker);
      } else {
        console.warn('Skipping marker due to invalid coordinates:', markerData);
      }
    });

    markerClusterGroup.addTo(mapRef.current);
    markerClusterGroupRef.current = markerClusterGroup;
  }, [markersData, isDarkMode, t, onHashtagClickFromPopup]); // MODIFIED: Changed dependency `markersData` to reflect it's now coming from props

  const handleAddMarker = useCallback(async (newMarkerData: MarkerData) => {
    console.log('Attempting to add new marker via API:', newMarkerData);
    setIsLoading(true);
    setError(null);
    try {
      const content: ContentSource = {
        id: '', // временно пусто, если не требуется на клиенте
        type: 'attraction' as "attraction" | "restaurant" | "nature" | "other", // или другое подходящее значение
        location: { latitude: newMarkerData.latitude, longitude: newMarkerData.longitude },
        creatorId: '', // временно пусто, если не требуется на клиенте
        title: newMarkerData.title,
        description: newMarkerData.description,
        // ... другие поля
      };
      const savedMarker = await markerService.createMarkerFromContent(content);
      console.log('Marker successfully added to DB:', savedMarker);
      setMarkersData(prevMarkers => [...prevMarkers, savedMarker]); // ADDED: Update markersData after adding new marker
        setIsLoading(false);

      if (mapRef.current && tempMarkerRef.current) {
        console.log('Removing temporary marker after successful add.');
        mapRef.current.removeLayer(tempMarkerRef.current);
        setTempMarker(null);
      }
      setMapMessage(null);
    } catch (err) {
      console.error('Error adding new marker:', err);
      setError(t('map.error.add_marker'));
      setIsLoading(false);
    }
  }, [t]);

  const handleCancelAddMarker = useCallback(() => {
    // Удаляем временную метку, если пользователь отменил форму
    if (mapRef.current && tempMarkerRef.current) {
      console.log('Cancelling add marker. Removing temporary marker.');
      mapRef.current.removeLayer(tempMarkerRef.current);
      setTempMarker(null);
    }
    setCoordsForNewMarker(null);
    setIsAddingMarkerMode(false);
    setMapMessage(null);
  }, []);



  return (
    <MapContainer>
      <MapWrapper id="map" style={mapStyle}>
      
        <AddMarkerButton
          onAddMarker={handleAddMarker}
          setIsAddingMarkerMode={setIsAddingMarkerMode}
          coordsForNewMarker={coordsForNewMarker}
          setCoordsForNewMarker={setCoordsForNewMarker}
          isAddingMarkerMode={isAddingMarkerMode}
          onCancelAddMarker={handleCancelAddMarker}
          setMapMessage={setMapMessage}
        />
        <LegendButton onClick={() => setLegendOpen(true)}>
          <i className="fas fa-question-circle"></i>
        </LegendButton>
        {mapMessage && <MapMessage>{mapMessage}</MapMessage>}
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
      {legendOpen && <MapLegend onClose={() => setLegendOpen(false)} />}
    </MapContainer>
  );
};

export default Map;