import React, { useState } from 'react';
import { Settings, Heart, Layers, MapPin, Search, Navigation } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import './MapActionButtons.css';

interface MapActionButtonsProps {
  onSettingsClick: () => void;
  onFavoritesClick: () => void;
  favoritesCount: number;
  onLegendClick: () => void;
  onAddMarkerClick: () => void;
  isAddingMarkerMode: boolean;
  onSearchClick?: () => void;
  onRecordTrackClick?: () => void;
  isRecording?: boolean;
  /** Двухоконный режим - кнопки должны быть слева от постов */
  isTwoPanelMode?: boolean;
}

const MapActionButtons: React.FC<MapActionButtonsProps> = ({
  onSettingsClick,
  onFavoritesClick,
  favoritesCount,
  onLegendClick,
  onAddMarkerClick,
  isAddingMarkerMode,
  onSearchClick,
  onRecordTrackClick,
  isRecording,
  isTwoPanelMode = false,
}) => {
  const { isDarkMode } = useTheme();
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);

  const buttons = [
    {
      id: 'settings',
      icon: Settings,
      label: 'Настройки карты',
      onClick: onSettingsClick,
      ariaLabel: 'Открыть настройки карты',
    },
    {
      id: 'favorites',
      icon: Heart,
      label: 'Избранное',
      onClick: onFavoritesClick,
      ariaLabel: 'Открыть избранное',
      badge: favoritesCount > 0 ? favoritesCount : undefined,
    },
    {
      id: 'legend',
      icon: Layers,
      label: 'Легенда карты',
      onClick: onLegendClick,
      ariaLabel: 'Открыть легенду карты',
    },
    {
      id: 'add-marker',
      icon: MapPin,
      label: 'Добавить метку на карту',
      onClick: onAddMarkerClick,
      ariaLabel: 'Добавить метку на карту',
      isActive: isAddingMarkerMode,
    },
    {
      id: 'record-track',
      icon: Navigation,
      label: isRecording ? 'Остановить запись трека' : 'Записать трек',
      onClick: onRecordTrackClick ?? (() => {}),
      ariaLabel: 'Записать GPS-трек',
      isActive: isRecording,
    },
  ];

  // Добавляем поиск, если передан обработчик
  if (onSearchClick) {
    buttons.push({
      id: 'search',
      icon: Search,
      label: 'Поиск мест или меток',
      onClick: onSearchClick,
      ariaLabel: 'Открыть поиск',
    });
  }

  const handleKeyDown = (e: React.KeyboardEvent, onClick: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div 
      className={`map-action-buttons-container ${isDarkMode ? 'dark' : ''} ${isTwoPanelMode ? 'two-panel-mode' : ''}`}
      role="toolbar"
      aria-label="Действия на карте"
      style={isTwoPanelMode ? { 
        right: 'calc(50% + 1.5cm)', // Слева от постов при двухоконном режиме
        transition: 'right 0.3s ease-in-out'
      } : undefined}
    >
      {buttons.map((button) => {
        const Icon = button.icon;
        const isActive = button.isActive || false;
        const isHovered = hoveredButton === button.id;

        return (
          <div
            key={button.id}
            className="map-action-button-wrapper"
            onMouseEnter={() => setHoveredButton(button.id)}
            onMouseLeave={() => setHoveredButton(null)}
          >
            <button
              className={`map-action-button ${isDarkMode ? 'dark' : ''} ${isActive ? 'active' : ''}`}
              onClick={button.onClick}
              onKeyDown={(e) => handleKeyDown(e, button.onClick)}
              aria-label={button.ariaLabel}
              role="button"
              tabIndex={0}
            >
              <Icon size={20} />
              {button.badge && (
                <span className="map-action-badge" aria-label={`${favoritesCount} избранных мест`}>
                  {button.badge}
                </span>
              )}
            </button>
            {isHovered && (
              <div className="map-action-tooltip" role="tooltip">
                {button.label}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default MapActionButtons;


