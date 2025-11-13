// src/pages/Calendar.tsx
import React, { useEffect, useMemo, useState, lazy, Suspense } from 'react';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { FaCalendar as _FaCalendar, FaCog as _FaCog, FaTimes as _FaTimes, FaQuestion, FaSearch, FaListAlt, FaMapMarkerAlt, FaCamera, FaLeaf } from 'react-icons/fa'; // future use
import { ChevronUp, ChevronDown, X } from 'lucide-react';
import { MirrorGradientContainer, usePanelRegistration } from '../components/MirrorGradientProvider';
import '../styles/GlobalStyles.css';
import '../styles/PageLayout.css';

// Импортируем все компоненты сразу для быстрой загрузки
import { TravelCalendar, categories } from '../components/TravelCalendar';
import { SmartEventSearch } from '../components/Events/SmartEventSearch';
import { EventPreview } from '../components/Events/EventPreview';
import { EventBlocksSelector } from '../components/Events/EventBlocksSelector';
import { EventBlocksEditor } from '../components/Events/EventBlocksEditor';

const CalendarPage: React.FC = () => {
  const { registerPanel, unregisterPanel } = usePanelRegistration();

  // Состояния для боковых панелей
  const [leftPanelOpen, setLeftPanelOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [, setShowLegend] = useState(false);
  const [showEventPreview, setShowEventPreview] = useState(false);

  // Состояние конструктора событий
  const [eventConstructor, setEventConstructor] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: {
      title: '',
      address: '',
      coordinates: { lat: 0, lng: 0 }
    },
    category: '',
    hashtags: [] as string[],
    hashtagInput: '',
    photos: [] as string[],
    // Дополнительные блоки
    selectedBlocks: [] as string[],
    blocks: {
      howToGet: {
        metro: '',
        car: '',
        bus: ''
      },
      whereToStay: [] as Array<{
        name: string;
        distance: string;
        price: string;
      }>,
      whereToEat: [] as Array<{
        name: string;
        distance: string;
        cuisine: string;
      }>,
      whatToSee: [] as Array<{
        name: string;
        distance: string;
        description: string;
      }>
    },
    // Дополнительные параметры
    organizer: '',
    budget: '',
    difficulty: '',
    status: '',
    // Состояния аккордеона
    showBasicInfo: false,
    showCategories: false,
    showLocation: false,
    showAdditional: false,
    showSeasonsHashtags: false,
    showPhotos: false,
    showAdditionalParams: false
  });

  // Локальная оценка полноты события (зеркало бэкенда)
  const completeness = useMemo(() => {
    let score = 0;
    let max = 0;
    const add = (ok: boolean, weight: number) => { max += weight; if (ok) score += weight; };

    add((eventConstructor.title?.trim()?.length || 0) >= 5, 20);
    add((eventConstructor.description?.trim()?.length || 0) >= 80, 25);
    add(!!eventConstructor.date, 15);
    add((eventConstructor.location?.title?.trim()?.length || 0) > 0, 10); // city surrogate
    add(typeof eventConstructor.location?.coordinates?.lat === 'number' && typeof eventConstructor.location?.coordinates?.lng === 'number', 10);
    add((eventConstructor.photos?.length || 0) > 0, 10);
    add(!!eventConstructor.category, 10);

    const percent = max ? Math.round((score / max) * 100) : 0;
    const status = percent >= 90 ? 'excellent' : percent >= 80 ? 'good' : percent >= 60 ? 'acceptable' : percent >= 40 ? 'poor' : 'incomplete';
    return { score: percent, status };
  }, [eventConstructor]);

  // Оценка очков за привязки (MVP): где жить/есть/как добраться/что посмотреть
  const pointsEstimate = useMemo(() => {
    const statusPoints = { excellent: 50, good: 35, acceptable: 20, poor: 10, incomplete: 0 } as const;
    const base = statusPoints[completeness.status as keyof typeof statusPoints] ?? 0;
    const hotels = eventConstructor.blocks.whereToStay?.length || 0;
    const restaurants = eventConstructor.blocks.whereToEat?.length || 0;
    const see = eventConstructor.blocks.whatToSee?.length || 0; // не даем бонус сейчас
    const routes = eventConstructor.selectedBlocks.includes('howToGet') ? 1 : 0; // если указан блок "как добраться"
    const attach = hotels * 5 + (routes * 8) + restaurants * 4;
    return { base, attach, total: base + attach };
  }, [completeness.status, eventConstructor.blocks.whereToStay, eventConstructor.blocks.whereToEat, eventConstructor.blocks.whatToSee, eventConstructor.selectedBlocks]);

  // Регистрация панели
  useEffect(() => {
    registerPanel();
    return () => {
      unregisterPanel();
    };
  }, [registerPanel, unregisterPanel]);

  // Обработчики для дополнительных блоков
  const handleToggleBlock = (blockId: string) => {
    setEventConstructor(prev => ({
      ...prev,
      selectedBlocks: prev.selectedBlocks.includes(blockId)
        ? prev.selectedBlocks.filter(id => id !== blockId)
        : [...prev.selectedBlocks, blockId]
    }));
  };

  const handleUpdateBlocks = (blocks: any) => {
    setEventConstructor(prev => ({
      ...prev,
      blocks: { ...prev.blocks, ...blocks }
    }));
  };

  // Обработчик добавления хэштега
  const handleAddHashtag = () => {
    if (eventConstructor.hashtagInput.trim()) {
      setEventConstructor(prev => ({
        ...prev,
        hashtags: [...prev.hashtags, prev.hashtagInput.trim()],
        hashtagInput: ''
      }));
    }
  };

  // Обработчик удаления хэштега
  const handleRemoveHashtag = (index: number) => {
    setEventConstructor(prev => ({
      ...prev,
      hashtags: prev.hashtags.filter((_, i) => i !== index)
    }));
  };

  // Обработчик добавления фото
  const handleAddPhoto = (url: string) => {
    if (url.trim()) {
      setEventConstructor(prev => ({
        ...prev,
        photos: [...prev.photos, url.trim()]
      }));
    }
  };

  // Обработчик удаления фото
  const handleRemovePhoto = (index: number) => {
    setEventConstructor(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
  };

  // Обработчик создания события
  const handleCreateEvent = async () => {
    try {
      const token = localStorage.getItem('token') || '';
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Преобразуем данные события в формат бэкенда
      const eventData = {
        title: eventConstructor.title,
        description: eventConstructor.description,
        start_datetime: eventConstructor.date && eventConstructor.time 
          ? `${eventConstructor.date}T${eventConstructor.time}:00.000Z`
          : eventConstructor.date ? `${eventConstructor.date}T12:00:00.000Z` : new Date().toISOString(),
        end_datetime: eventConstructor.date 
          ? `${eventConstructor.date}T23:59:59.000Z`
          : new Date(Date.now() + 24*60*60*1000).toISOString(),
        location: eventConstructor.location.title || eventConstructor.location.address || 'Место не указано',
        category: eventConstructor.category || 'flights',
        photo_urls: eventConstructor.photos,
        hashtags: eventConstructor.hashtags,
        is_public: true,
        organizer: eventConstructor.organizer,
        latitude: eventConstructor.location.coordinates.lat || null,
        longitude: eventConstructor.location.coordinates.lng || null
      };

      const response = await fetch('/api/events', {
        method: 'POST',
        headers,
        body: JSON.stringify(eventData),
      });

      const result = await response.json();
      
      if (response.ok) {
        // Сохраняем ID созданного события
        (window as any).__lastCreatedEventId = result.id;
        alert('Событие успешно создано!');
        setShowEventPreview(true);
        
        // Сброс формы
        setEventConstructor({
          title: '',
          description: '',
          date: '',
          time: '',
          location: {
            title: '',
            address: '',
            coordinates: { lat: 0, lng: 0 }
          },
          category: '',
          hashtags: [],
          hashtagInput: '',
          photos: [],
          selectedBlocks: [],
          blocks: {
            howToGet: { metro: '', car: '', bus: '' },
            whereToStay: [],
            whereToEat: [],
            whatToSee: []
          },
          organizer: '',
          budget: '',
          difficulty: '',
          status: '',
          showBasicInfo: false,
          showCategories: false,
          showLocation: false,
          showAdditional: false,
          showSeasonsHashtags: false,
          showPhotos: false,
          showAdditionalParams: false
        });
      } else {
        alert(`Ошибка при создании события: ${result.message || 'Неизвестная ошибка'}`);
      }
    } catch (error) {
      console.error('Ошибка создания события:', error);
      alert('Ошибка при создании события');
    }
  };

  return (
    <MirrorGradientContainer className="page-layout-container page-container calendar-mode">
      <div className="page-main-area">
        <div className="page-content-wrapper">
          <div className="page-main-panel relative">
            {/* Кнопка легенды будет добавлена ниже внутри правого контейнера, чтобы встать прямо под "Информация о событиях" */}
            {/* Кнопки управления по бокам */}
            <div
              className="page-side-buttons left"
              style={{
                '--left-button-size': '47px',
                '--left-button-border-width': '2px',
                '--left-button-border-color': '#8E9093',
                '--left-button-bg': '#FFFFFF',
                // Возвращаем к стандартному левому положению
                '--left-top': '50%',
                '--left-translateY': '-50%',
                '--left-offset': '4px', // стандартное расстояние от левого края
                '--left-gap': '12px', // расстояние между кнопками если будет несколько
              } as React.CSSProperties}
            >
              <button
                className="page-side-button left"
                onClick={() => setLeftPanelOpen(true)}
                title="Добавить событие"
              >
                <_FaCalendar className="text-gray-600" size={20} />
              </button>
            </div>
            <div
              className="page-side-buttons right"
              style={{
                '--right-top': '50%',
                '--right-translateY': '-50%',
                '--right-offset': '8px',
                '--right-gap': '4mm', // точно 7мм между кнопками
                '--right-button-size': '47px',
                '--right-button-border-width': '2px',
                '--right-button-border-color': '#8E9093',
                '--right-button-bg': '#ffffff',
              } as React.CSSProperties}
            >
              <button
                className="page-side-button right"
                onClick={() => setRightPanelOpen(true)}
                title="Информация о событиях"
              >
                <_FaCog className="text-gray-600" size={20} />
              </button>
              {/* Легенда - в том же контейнере, прямо под информацией */}
              <button
                className="page-side-button right"
                onClick={() => setShowLegend(true)}
                title="Легенда событий"
                style={{
                  ['--right-button-bg' as any]: '#ffffff',
                  ['--right-button-border-color' as any]: '#8E9093',
                  ['--right-button-border-width' as any]: '2px',
                  ['--right-button-size' as any]: '47px'
                } as React.CSSProperties}
              >
                <FaQuestion className="text-blue-600" size={20} />
              </button>
            </div>
            {/* Основной контент - растянутый на весь контейнер */}
            <div className="h-full w-full relative">
              <div className="map-content-container h-full w-full">
                {/* Заголовок контента */}
                <div className="map-content-header">
                  <div className="flex items-center justify-center w-full">
                    <div className="flex items-center space-x-2">
                      <_FaCalendar className="w-5 h-5 text-slate-400" />
                      <h1 className="text-lg font-semibold text-slate-800">Календарь событий</h1>
                    </div>
                  </div>
                </div>
                {/* Область контента - растянута на максимум */}
                <div className="map-area h-full w-full">
                  <div className="full-height-content h-full w-full">
                    <div className="h-full w-full flex items-center justify-center">
                      <TravelCalendar />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Правая выдвигающаяся панель — умный поиск событий */}
            <div className={`page-slide-panel right ${rightPanelOpen ? 'open' : ''}`}>
              <div className="page-slide-panel-content">
                {rightPanelOpen ? (
                  <SmartEventSearch 
                    isOpen={rightPanelOpen}
                    onClose={() => setRightPanelOpen(false)}
                  />
                ) : (
                  <div className="text-center p-4 text-gray-500">
                    Панель поиска закрыта
                  </div>
                )}
              </div>
            </div>
            {/* Затемнение при открытых панелях */}
            <div className={`page-overlay ${(leftPanelOpen || rightPanelOpen) ? 'active' : ''}`} />

            {/* Левая выдвигающаяся панель — добавить событие */}
            <div className={`page-slide-panel left ${leftPanelOpen ? 'open' : ''}`}>
              <div className="page-slide-panel-content h-full flex flex-col bg-white">
                {/* Заголовок точно как в SmartEventSearch */}
                <div className="bg-[#dadada] px-4 py-3 border-b-[1.5px] border-[#bcbcbc] rounded-t-2xl">
                  <div className="flex justify-between items-center">
                    <h2 style={{ fontSize: '0.98em', fontWeight: 'bold', color: '#222' }}>Добавить событие</h2>
                <button
                      onClick={() => setLeftPanelOpen(false)}
                      style={{ fontSize: '20px', color: '#666' }}
                      className="hover:text-[#333]"
                >
                  <_FaTimes size={20} />
                </button>
              </div>
                </div>

                {/* Основной контент - аккордеон как в ElegantAccordionForm */}
                <div className="flex-1 overflow-y-auto">
                  {/* Основная информация */}
                  <div className="border-b-[1.5px] border-[#bcbcbc]">
                    <button
                      onClick={() => {
                        setEventConstructor(prev => ({
                          ...prev,
                          showBasicInfo: !prev.showBasicInfo,
                          showCategories: false,
                          showLocation: false,
                          showAdditional: false,
                          showSeasonsHashtags: false,
                          showPhotos: false,
                          showAdditionalParams: false
                        }));
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center transition-colors duration-200 ${
                        eventConstructor.showBasicInfo ? 'bg-[#f4f4f4]' : 'bg-white'
                      } hover:bg-[#f4f4f4]`}
                    >
                      <div className="w-8 h-8 flex items-center justify-center text-[#888] mr-3">
                        <FaSearch />
                      </div>
                      <span className="flex-1 text-[#222]" style={{ fontSize: '0.88em', fontWeight: '600' }}>
                        {eventConstructor.title ? `Основная информация: ${eventConstructor.title}` : 'Основная информация'}
                      </span>
                      <div className="w-4 h-4 flex items-center justify-center text-[#888]">
                        {eventConstructor.showBasicInfo ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {eventConstructor.showBasicInfo && (
                      <div className="px-4 py-3 bg-white border-t border-[#bcbcbc]">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Название события *</label>
                            <input
                              type="text"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.title}
                              onChange={(e) => setEventConstructor({ ...eventConstructor, title: e.target.value })}
                              placeholder="Введите название события"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Описание</label>
                            <textarea
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 h-24"
                              value={eventConstructor.description}
                              onChange={(e) => setEventConstructor({ ...eventConstructor, description: e.target.value })}
                              placeholder="Описание события..."
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Дата</label>
                              <input
                                type="date"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                                value={eventConstructor.date}
                                onChange={(e) => setEventConstructor({ ...eventConstructor, date: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Время</label>
                              <input
                                type="time"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                                value={eventConstructor.time}
                                onChange={(e) => setEventConstructor({ ...eventConstructor, time: e.target.value })}
                              />
                            </div>
                </div>
              </div>
            </div>
                    )}
                  </div>

                  {/* Категории */}
                  <div className="border-b-[1.5px] border-[#bcbcbc]">
                  <button
                      onClick={() => {
                        setEventConstructor(prev => ({
                          ...prev,
                          showBasicInfo: false,
                          showCategories: !prev.showCategories,
                          showLocation: false,
                          showAdditional: false,
                          showSeasonsHashtags: false,
                          showPhotos: false,
                          showAdditionalParams: false
                        }));
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center transition-colors duration-200 ${
                        eventConstructor.showCategories ? 'bg-[#f4f4f4]' : 'bg-white'
                      } hover:bg-[#f4f4f4]`}
                    >
                      <div className="w-8 h-8 flex items-center justify-center text-[#888] mr-3">
                        <FaListAlt />
                      </div>
                      <span className="flex-1 text-[#222]" style={{ fontSize: '0.88em', fontWeight: '600' }}>
                        {eventConstructor.category ? `Категория: ${categories.find(cat => cat.id === eventConstructor.category)?.name || eventConstructor.category}` : 'Категория'}
                          </span>
                      <div className="w-4 h-4 flex items-center justify-center text-[#888]">
                        {eventConstructor.showCategories ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {eventConstructor.showCategories && (
                      <div className="px-4 py-3 bg-white border-t border-[#bcbcbc]">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Выберите категорию</label>
                            <select
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.category}
                              onChange={(e) => setEventConstructor({ ...eventConstructor, category: e.target.value })}
                            >
                              <option value="">Выберите категорию</option>
                              {categories.map(category => (
                                <option key={category.id} value={category.id}>
                                  {category.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Местоположение */}
                  <div className="border-b-[1.5px] border-[#bcbcbc]">
                    <button
                      onClick={() => {
                        setEventConstructor(prev => ({
                          ...prev,
                          showBasicInfo: false,
                          showCategories: false,
                          showLocation: !prev.showLocation,
                          showAdditional: false,
                          showSeasonsHashtags: false,
                          showPhotos: false,
                          showAdditionalParams: false
                        }));
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center transition-colors duration-200 ${
                        eventConstructor.showLocation ? 'bg-[#f4f4f4]' : 'bg-white'
                      } hover:bg-[#f4f4f4]`}
                    >
                      <div className="w-8 h-8 flex items-center justify-center text-[#888] mr-3">
                        <FaMapMarkerAlt />
                      </div>
                      <span className="flex-1 text-[#222]" style={{ fontSize: '0.88em', fontWeight: '600' }}>
                        {eventConstructor.location.title ? `Местоположение: ${eventConstructor.location.title}` : 'Местоположение'}
                      </span>
                      <div className="w-4 h-4 flex items-center justify-center text-[#888]">
                        {eventConstructor.showLocation ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {eventConstructor.showLocation && (
                      <div className="px-4 py-3 bg-white border-t border-[#bcbcbc]">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Название места</label>
                            <input
                              type="text"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.location.title}
                              onChange={(e) => setEventConstructor({ 
                                ...eventConstructor, 
                                location: { ...eventConstructor.location, title: e.target.value }
                              })}
                              placeholder="Название места проведения"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Адрес</label>
                            <input
                              type="text"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.location.address}
                              onChange={(e) => setEventConstructor({ 
                                ...eventConstructor, 
                                location: { ...eventConstructor.location, address: e.target.value }
                              })}
                              placeholder="Адрес места проведения"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Дополнительные блоки */}
                  <div className="border-b-[1.5px] border-[#bcbcbc]">
                    <button
                      onClick={() => {
                        setEventConstructor(prev => ({
                          ...prev,
                          showBasicInfo: false,
                          showCategories: false,
                          showLocation: false,
                          showAdditional: !prev.showAdditional,
                          showSeasonsHashtags: false,
                          showPhotos: false,
                          showAdditionalParams: false
                        }));
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center transition-colors duration-200 ${
                        eventConstructor.showAdditional ? 'bg-[#f4f4f4]' : 'bg-white'
                      } hover:bg-[#f4f4f4]`}
                    >
                      <div className="w-8 h-8 flex items-center justify-center text-[#888] mr-3">
                        <FaLeaf />
                      </div>
                      <span className="flex-1 text-[#222]" style={{ fontSize: '0.88em', fontWeight: '600' }}>
                        Дополнительные блоки
                      </span>
                      <div className="w-4 h-4 flex items-center justify-center text-[#888]">
                        {eventConstructor.showAdditional ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {eventConstructor.showAdditional && (
                      <div className="px-4 py-3 bg-white border-t border-[#bcbcbc]">
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Выберите блоки для включения</label>
                            <EventBlocksSelector
                              selectedBlocks={eventConstructor.selectedBlocks}
                              onToggleBlock={handleToggleBlock}
                            />
                          </div>
                          {eventConstructor.selectedBlocks.length > 0 && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Настройте выбранные блоки</label>
                              <EventBlocksEditor
                                blocks={eventConstructor.blocks}
                                onUpdateBlocks={handleUpdateBlocks}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Хэштеги */}
                  <div className="border-b-[1.5px] border-[#bcbcbc]">
                    <button
                      onClick={() => {
                        setEventConstructor(prev => ({
                          ...prev,
                          showBasicInfo: false,
                          showCategories: false,
                          showLocation: false,
                          showAdditional: false,
                          showSeasonsHashtags: !prev.showSeasonsHashtags,
                          showPhotos: false,
                          showAdditionalParams: false
                        }));
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center transition-colors duration-200 ${
                        eventConstructor.showSeasonsHashtags ? 'bg-[#f4f4f4]' : 'bg-white'
                      } hover:bg-[#f4f4f4]`}
                    >
                      <div className="w-8 h-8 flex items-center justify-center text-[#888] mr-3">
                        <FaSearch />
                      </div>
                      <span className="flex-1 text-[#222]" style={{ fontSize: '0.88em', fontWeight: '600' }}>
                        Хэштеги
                      </span>
                      <div className="w-4 h-4 flex items-center justify-center text-[#888]">
                        {eventConstructor.showSeasonsHashtags ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {eventConstructor.showSeasonsHashtags && (
                      <div className="px-4 py-3 bg-white border-t border-[#bcbcbc]">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Добавить хэштег</label>
                            <div className="flex space-x-2">
                              <input
                                type="text"
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                                value={eventConstructor.hashtagInput}
                                onChange={(e) => setEventConstructor({ ...eventConstructor, hashtagInput: e.target.value })}
                                placeholder="Введите хэштег"
                                onKeyPress={(e) => e.key === 'Enter' && handleAddHashtag()}
                              />
                              <button
                                onClick={handleAddHashtag}
                                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                              >
                                Добавить
                              </button>
                            </div>
                          </div>
                          {eventConstructor.hashtags.length > 0 && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Текущие хэштеги</label>
                              <div className="flex flex-wrap gap-2">
                                {eventConstructor.hashtags.map((hashtag, index) => (
                                  <span
                                    key={index}
                                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                                  >
                                    #{hashtag}
                                    <button
                                      onClick={() => handleRemoveHashtag(index)}
                                      className="ml-2 text-blue-600 hover:text-blue-800"
                                    >
                                      <X size={14} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Фотографии */}
                  <div className="border-b-[1.5px] border-[#bcbcbc]">
                    <button
                      onClick={() => {
                        setEventConstructor(prev => ({
                          ...prev,
                          showBasicInfo: false,
                          showCategories: false,
                          showLocation: false,
                          showAdditional: false,
                          showSeasonsHashtags: false,
                          showPhotos: !prev.showPhotos,
                          showAdditionalParams: false
                        }));
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center transition-colors duration-200 ${
                        eventConstructor.showPhotos ? 'bg-[#f4f4f4]' : 'bg-white'
                      } hover:bg-[#f4f4f4]`}
                    >
                      <div className="w-8 h-8 flex items-center justify-center text-[#888] mr-3">
                        <FaCamera />
                      </div>
                      <span className="flex-1 text-[#222]" style={{ fontSize: '0.88em', fontWeight: '600' }}>
                        Фотографии
                      </span>
                      <div className="w-4 h-4 flex items-center justify-center text-[#888]">
                        {eventConstructor.showPhotos ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {eventConstructor.showPhotos && (
                      <div className="px-4 py-3 bg-white border-t border-[#bcbcbc]">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Добавить фото по URL</label>
                            <div className="flex space-x-2">
                              <input
                                type="url"
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                                placeholder="https://example.com/photo.jpg"
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter') {
                                    handleAddPhoto((e.target as HTMLInputElement).value);
                                    (e.target as HTMLInputElement).value = '';
                                  }
                                }}
                              />
                              <button
                                onClick={(e) => {
                                  const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                  handleAddPhoto(input.value);
                                  input.value = '';
                                }}
                                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                              >
                                Добавить
                              </button>
                            </div>
                          </div>
                          {eventConstructor.photos.length > 0 && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Текущие фотографии</label>
                              <div className="grid grid-cols-2 gap-2">
                                {eventConstructor.photos.map((photo, index) => (
                                  <div key={index} className="relative">
                                    <img
                                      src={photo}
                                      alt={`Фото ${index + 1}`}
                                      className="w-full h-24 object-cover rounded-lg"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                      }}
                                    />
                                    <button
                                      onClick={() => handleRemovePhoto(index)}
                                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                                    >
                                      <X size={12} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Дополнительные параметры */}
                  <div className="border-b-[1.5px] border-[#bcbcbc]">
                    <button
                      onClick={() => {
                        setEventConstructor(prev => ({
                          ...prev,
                          showBasicInfo: false,
                          showCategories: false,
                          showLocation: false,
                          showAdditional: false,
                          showSeasonsHashtags: false,
                          showPhotos: false,
                          showAdditionalParams: !prev.showAdditionalParams
                        }));
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center transition-colors duration-200 ${
                        eventConstructor.showAdditionalParams ? 'bg-[#f4f4f4]' : 'bg-white'
                      } hover:bg-[#f4f4f4]`}
                    >
                      <div className="w-8 h-8 flex items-center justify-center text-[#888] mr-3">
                        <FaSearch />
                      </div>
                      <span className="flex-1 text-[#222]" style={{ fontSize: '0.88em', fontWeight: '600' }}>
                        Дополнительные параметры
                      </span>
                      <div className="w-4 h-4 flex items-center justify-center text-[#888]">
                        {eventConstructor.showAdditionalParams ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {eventConstructor.showAdditionalParams && (
                      <div className="px-4 py-3 bg-white border-t border-[#bcbcbc]">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Организатор</label>
                            <input
                              type="text"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.organizer}
                              onChange={(e) => setEventConstructor({ ...eventConstructor, organizer: e.target.value })}
                              placeholder="Название организатора"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Бюджет</label>
                            <input
                              type="text"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.budget}
                              onChange={(e) => setEventConstructor({ ...eventConstructor, budget: e.target.value })}
                              placeholder="Бюджет события"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Сложность</label>
                            <select
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.difficulty}
                              onChange={(e) => setEventConstructor({ ...eventConstructor, difficulty: e.target.value })}
                            >
                              <option value="">Выберите сложность</option>
                              <option value="easy">Легкая</option>
                              <option value="medium">Средняя</option>
                              <option value="hard">Сложная</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Статус</label>
                            <select
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                              value={eventConstructor.status}
                              onChange={(e) => setEventConstructor({ ...eventConstructor, status: e.target.value })}
                            >
                              <option value="">Выберите статус</option>
                              <option value="draft">Черновик</option>
                              <option value="published">Опубликовано</option>
                              <option value="archived">Архив</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Футер с кнопками */}
                <div className="bg-[#dadada] px-4 py-3 border-t-[1.5px] border-[#bcbcbc] rounded-b-2xl">
                  {/* Прогресс заполнения и предполагаемые очки */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ fontSize: 12, color: '#444', fontWeight: 600 }}>Полнота:</div>
                      <div style={{ width: 120, height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ width: `${completeness.score}%`, height: '100%', background: completeness.score >= 80 ? '#10b981' : completeness.score >= 60 ? '#f59e0b' : '#ef4444' }} />
                      </div>
                      <div style={{ fontSize: 12, color: '#444' }}>{completeness.score}%</div>
                    </div>
                    <div style={{ fontSize: 12, color: '#444' }}>Очки: <span style={{ fontWeight: 700 }}>{pointsEstimate.total}</span> <span style={{ color: '#6b7280' }}>({pointsEstimate.base} + {pointsEstimate.attach})</span></div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={handleCreateEvent}
                      className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium"
                    >
                      Создать событие
                    </button>
                    <button
                      onClick={async () => {
                        // Попытка начислить очки — сработает только для уже сохранённого на бэкенде события с id
                        const eventId = (window as any).__lastCreatedEventId;
                        if (!eventId) { alert('Сначала сохраните событие. Сейчас показана только оценка и предположительные очки.'); return; }
                        try {
                          const token = localStorage.getItem('token') || '';
                          const resp = await fetch(`/api/events/${eventId}/award-points`, { method: 'POST', headers: token ? { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' } });
                          const js = await resp.json();
                          if (resp.ok && js.success) alert(`Начислено очков: ${js.data.points.totalPoints}`);
                          else alert(js.message || 'Не удалось начислить очки');
                        } catch {
                          alert('Не удалось начислить очки');
                        }
                      }}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium"
                    >
                      Начислить очки
                    </button>
                    <button
                      onClick={() => setShowEventPreview(true)}
                      className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-medium"
                    >
                      Превью
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Модальное окно превью события */}
      {showEventPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Превью события</h2>
              <button
                onClick={() => setShowEventPreview(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>
            <EventPreview
              event={{
                title: eventConstructor.title || 'Название события',
                description: eventConstructor.description || 'Описание события',
                date: eventConstructor.date || '2024-01-01',
                time: eventConstructor.time || '12:00',
                location: {
                  title: eventConstructor.location.title || 'Место проведения',
                  address: eventConstructor.location.address || 'Адрес',
                  coordinates: eventConstructor.location.coordinates
                },
                category: eventConstructor.category || 'flights',
                hashtags: eventConstructor.hashtags,
                photos: eventConstructor.photos,
                // Дополнительные блоки
                howToGet: eventConstructor.selectedBlocks.includes('howToGet') ? eventConstructor.blocks.howToGet : undefined,
                whereToStay: eventConstructor.selectedBlocks.includes('whereToStay') ? eventConstructor.blocks.whereToStay : undefined,
                whereToEat: eventConstructor.selectedBlocks.includes('whereToEat') ? eventConstructor.blocks.whereToEat : undefined,
                whatToSee: eventConstructor.selectedBlocks.includes('whatToSee') ? eventConstructor.blocks.whatToSee : undefined
              }}
              isPreview={true}
            />
          </div>
        </div>
      )}
    </MirrorGradientContainer>
  );
};

export default CalendarPage;