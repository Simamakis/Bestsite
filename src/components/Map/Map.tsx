import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../contexts/ThemeContext';
import { useMapStyle } from '../../hooks/useMapStyle';
import { MapContainer, MapWrapper, LoadingOverlay, ErrorMessage } from './Map.styles';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import MarkerPopup from './MarkerPopup';

interface BasicMarkerData {
  id: string;
  coordinates: [number, number];
  title: string;
  description: string;
}

interface MarkerData {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  category: string;
  photos: string[];
  rating: number;
  description: string;
  author_id: string;
  author_name: string;
  added_at: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  hashtags: string[];
  is_paid?: boolean;
}

interface MapProps {
  center: [number, number];
  zoom: number;
  markers: BasicMarkerData[];
  onMapClick?: (coordinates: [number, number]) => void;
}

const Map: React.FC<MapProps> = ({ center, zoom, markers, onMapClick }) => {
  const { t } = useTranslation();
  const { isDarkMode } = useTheme();
  const mapRef = useRef<L.Map | null>(null);
  const activePopupRoots = useRef<Record<string, Root>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mapStyle = useMapStyle();

  useEffect(() => {
    if (!mapRef.current) {
      try {
        console.log('Initializing map...');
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

        markers.forEach(markerData => {
          const leafletMarker = L.marker(markerData.coordinates).addTo(map);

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

                const fullMarkerData: MarkerData = {
                  id: markerData.id,
                  latitude: markerData.coordinates[0],
                  longitude: markerData.coordinates[1],
                  title: markerData.title,
                  description: markerData.description,
                  category: 'default',
                  photos: [],
                  rating: 0,
                  author_id: 'unknown',
                  author_name: 'Guest',
                  added_at: new Date().toISOString().split('T')[0],
                  likes_count: 0,
                  comments_count: 0,
                  shares_count: 0,
                  hashtags: [],
                  is_paid: false,
                };

                root.render(
                  <MarkerPopup
                    marker={fullMarkerData}
                    onClose={() => {
                      if (leafletMarker.getPopup()) {
                        leafletMarker.closePopup();
                      }
                    }}
                  />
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
        });

        mapRef.current = map;

        if (onMapClick) {
          map.on('click', (e: L.LeafletMouseEvent) => {
            onMapClick([e.latlng.lat, e.latlng.lng]);
          });
        }

        console.log('Map initialization complete');
        setIsLoading(false);
      } catch (err) {
        console.error('Error initializing map:', err);
        setError(t('map.error.initialization'));
        setIsLoading(false);
      }
    }

    return () => {
      if (mapRef.current) {
        console.log('Cleaning up map...');
        Object.values(activePopupRoots.current).forEach((root) => {
          try {
            root.unmount();
          } catch (err) {
            console.error('Error unmounting root:', err);
          }
        });
        activePopupRoots.current = {};

        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [center, zoom, onMapClick, t, isDarkMode, markers]);

  return (
    <MapContainer>
      <MapWrapper id="map" style={mapStyle} />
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
    </MapContainer>
  );
};

export default Map;