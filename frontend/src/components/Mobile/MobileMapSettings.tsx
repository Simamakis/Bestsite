import React, { useState } from 'react';
import { X, Star, MapPin, Filter, Layers, Navigation, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useFavorites } from '@/contexts/FavoritesContext';

interface MobileMapSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onFilterChange?: (filter: string) => void;
  activeFilter?: string;
  mode?: 'map' | 'planner'; // Режим: карта или планировщик
}

const MobileMapSettings: React.FC<MobileMapSettingsProps> = ({
  isOpen,
  onClose,
  onFilterChange,
  activeFilter = 'all',
  mode = 'map',
}) => {
  const favorites = useFavorites();
  const [activeTab, setActiveTab] = useState<'filters' | 'settings'>('filters');

  const filterOptions = mode === 'map' ? [
    { id: 'all', label: 'Все метки', icon: <MapPin className="w-4 h-4" /> },
    { id: 'favorites', label: 'Избранное', icon: <Star className="w-4 h-4" />, count: favorites?.favoritePlaces?.length || 0 },
    { id: 'nearby', label: 'Рядом со мной', icon: <Navigation className="w-4 h-4" /> },
  ] : [
    { id: 'standard', label: 'Стандартная', icon: <Navigation className="w-4 h-4" /> },
    { id: 'fast', label: 'Быстрая', icon: <Navigation className="w-4 h-4" /> },
    { id: 'short', label: 'Короткая', icon: <Navigation className="w-4 h-4" /> },
  ];

  const mapSettings = [
    { id: 'standard', label: 'Стандартная карта' },
    { id: 'satellite', label: 'Спутник' },
    { id: 'terrain', label: 'Рельеф' },
  ];

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Settings Panel */}
      <div
        className={cn(
          "fixed right-0 top-0 bottom-0 w-[85%] max-w-sm bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out overflow-y-auto",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-lg font-semibold">
              {mode === 'map' ? 'Настройки карты' : 'Настройки маршрута'}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border">
            <button
              onClick={() => setActiveTab('filters')}
              className={cn(
                "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                activeTab === 'filters'
                  ? "text-primary border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Filter className="w-4 h-4 inline mr-2" />
              Фильтры
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={cn(
                "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                activeTab === 'settings'
                  ? "text-primary border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Settings2 className="w-4 h-4 inline mr-2" />
              Настройки
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'filters' && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Показать метки</h3>
                {filterOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => {
                      setActiveTab('filters');
                      onFilterChange?.(option.id);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between p-3 rounded-lg border transition-all",
                      activeFilter === option.id
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-background border-border hover:bg-muted"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-lg",
                        activeFilter === option.id ? "bg-primary/20" : "bg-muted"
                      )}>
                        {option.icon}
                      </div>
                      <span className="font-medium">{option.label}</span>
                    </div>
                    {option.count !== undefined && (
                      <span className="text-sm text-muted-foreground">
                        {option.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">Тип карты</h3>
                  <div className="space-y-2">
                    {mapSettings.map((setting) => (
                      <button
                        key={setting.id}
                        className="w-full flex items-center p-3 rounded-lg border border-border hover:bg-muted transition-colors"
                      >
                        <Layers className="w-4 h-4 mr-3 text-muted-foreground" />
                        <span className="font-medium">{setting.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Избранное */}
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">Избранное</h3>
                  <Card className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4 text-yellow-500" />
                        <span className="font-medium">Избранных мест</span>
                      </div>
                      <span className="text-lg font-bold text-primary">
                        {favorites?.favoritePlaces?.length || 0}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Все ваши сохранённые места отображаются на карте
                    </p>
                  </Card>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default MobileMapSettings;

