import React, { useState } from 'react';
import Map from '../components/Map/Map';
import HashtagFilter from '../components/HashtagFilter';

const MapPage: React.FC = () => {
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

  // Тестовые маркеры (только Волгоград, Владимир, Уфа)
  const testMarkers = [
    {
      id: '1',
      coordinates: [48.7071, 44.5169] as [number, number],
      title: 'Волгоград',
      description: 'Город-герой на Волге'
    },
    {
      id: '2',
      coordinates: [56.1290, 40.4069] as [number, number],
      title: 'Владимир',
      description: 'Древний город Золотого кольца'
    },
    {
      id: '3',
      coordinates: [54.7430, 55.9678] as [number, number],
      title: 'Уфа',
      description: 'Столица Башкортостана'
    }
  ];

  return (
    <div className="h-full bg-gray-50">
      <div className="container mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Карта интересных мест</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Сайдбар с фильтрами */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-lg font-semibold mb-3">Хэштеги</h3>
              <HashtagFilter
                hashtags={availableHashtags}
                selectedHashtags={selectedHashtags}
                onHashtagSelect={setSelectedHashtags}
              />
              
              {/* Дополнительные фильтры */}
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
          
          {/* Карта */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow h-[600px]">
              <Map
                center={[55.7558, 37.6173]}
                zoom={5}
                markers={testMarkers}
                onMapClick={(coordinates) => {
                  console.log('Clicked coordinates:', coordinates);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapPage; 