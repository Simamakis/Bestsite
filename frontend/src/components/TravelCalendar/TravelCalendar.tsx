import React, { useState, useEffect, lazy, Suspense } from 'react';
import { ChevronLeft, ChevronRight, Plane, Bed, Camera, Utensils, Bus, Backpack, Users, Share2, PartyPopper, Beer, Fish, Music, Trophy, Landmark, Flag, Store, Megaphone, Baby, Moon } from 'lucide-react';
import { mockEvents, MockEvent } from './mockEvents';
import { EventPreviewTooltip } from '../Events/EventPreviewTooltip';
import { EventsListModal } from '../Events/EventsListModal';
import { EventDetailPage } from '../Events/EventDetailPage';
import { ExternalEvent } from '../../services/externalEventsService';
import { getEventVisualClasses } from '../../utils/visualStates';
import { getEvents, EventApiItem } from '../../services/eventService';
import { useFavorites } from '../../contexts/FavoritesContext';

// Lazy компоненты
const LazyEventPreviewTooltip = lazy(() => import('../Events/EventPreviewTooltip').then(module => ({ default: module.EventPreviewTooltip })));
const LazyEventsListModal = lazy(() => import('../Events/EventsListModal').then(module => ({ default: module.EventsListModal })));
const LazyEventDetailPage = lazy(() => import('../Events/EventDetailPage').then(module => ({ default: module.EventDetailPage })));

export const categories = [
  { id: 'flights', name: 'Авиабилеты', icon: Plane, color: 'bg-red-500', textColor: 'text-red-600' },
  { id: 'hotels', name: 'Отели', icon: Bed, color: 'bg-orange-500', textColor: 'text-orange-600' },
  { id: 'attractions', name: 'Достопримечательности', icon: Camera, color: 'bg-sky-500', textColor: 'text-sky-600' },
  { id: 'restaurants', name: 'Рестораны', icon: Utensils, color: 'bg-emerald-500', textColor: 'text-emerald-600' },
  { id: 'transport', name: 'Транспорт', icon: Bus, color: 'bg-violet-500', textColor: 'text-violet-600' },
  { id: 'tours', name: 'Экскурсии', icon: Backpack, color: 'bg-amber-500', textColor: 'text-amber-600' },
  // Новые логичные типы событий
  { id: 'holiday', name: 'Праздник', icon: PartyPopper, color: 'bg-pink-500', textColor: 'text-pink-600' },
  { id: 'festival', name: 'Фестиваль', icon: Megaphone, color: 'bg-fuchsia-500', textColor: 'text-fuchsia-600' },
  { id: 'concert', name: 'Концерт', icon: Music, color: 'bg-indigo-500', textColor: 'text-indigo-600' },
  { id: 'sport', name: 'Спорт', icon: Trophy, color: 'bg-lime-500', textColor: 'text-lime-600' },
  { id: 'fishing', name: 'Рыболовное соревнование', icon: Fish, color: 'bg-cyan-500', textColor: 'text-cyan-600' },
  { id: 'oktoberfest', name: 'Октоберфест', icon: Beer, color: 'bg-yellow-400', textColor: 'text-yellow-600' },
  { id: 'parade', name: 'Парад', icon: Flag, color: 'bg-rose-500', textColor: 'text-rose-600' },
  { id: 'theater', name: 'Театр', icon: Megaphone, color: 'bg-purple-600', textColor: 'text-purple-700' },
  { id: 'market', name: 'Ярмарка', icon: Store, color: 'bg-orange-400', textColor: 'text-orange-600' },
  { id: 'heritage', name: 'История/Наследие', icon: Landmark, color: 'bg-teal-500', textColor: 'text-teal-600' },
  { id: 'kids', name: 'Для детей', icon: Baby, color: 'bg-blue-400', textColor: 'text-blue-600' },
  { id: 'nightlife', name: 'Ночная жизнь', icon: Moon, color: 'bg-neutral-800', textColor: 'text-neutral-800' }
];

const monthNames = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function getDaysInMonth(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const startDate = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  const days: (number | null)[] = [];
  for (let i = 0; i < startDate; i++) days.push(null);
  for (let day = 1; day <= daysInMonth; day++) days.push(day);
  return days;
}

function formatDateKey(dateIso: string) {
  return dateIso.split('T')[0];
}

function pickCategoryId(apiItem: EventApiItem): string {
  const raw = apiItem.event_type || apiItem.category || 'festival';
  const exists = categories.some(c => c.id === raw);
  return exists ? raw : 'festival';
}

function getCategoryById(categoryId: string) {
  return categories.find(cat => cat.id === categoryId);
}

interface TravelCalendarProps {
  selectedEventId?: string;
  showOnlySelected?: boolean;
}

const TravelCalendar: React.FC<TravelCalendarProps> = ({ selectedEventId }) => {
  const favorites = useFavorites();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [archiveEvents, setArchiveEvents] = useState<MockEvent[]>([]);
  const [hoveredDate, setHoveredDate] = useState<{ day: number; events: MockEvent[] } | null>(null);
  const [showEventsModal, setShowEventsModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<MockEvent | null>(null);
  const [realEvents, setRealEvents] = useState<MockEvent[]>([]);

  // Если передан selectedEventId, выделяем это событие
  useEffect(() => {
    if (selectedEventId && realEvents.length > 0) {
      const eventToSelect = realEvents.find(event => event.id.toString() === selectedEventId);
      if (eventToSelect) {
        setSelectedEvent(eventToSelect);
        setShowEventsModal(true);
      }
    }
  }, [selectedEventId, realEvents]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await getEvents();
        const mapped: MockEvent[] = data.map((e: any) => ({
          id: Number(e.id) || Math.abs(hashCode(e.id)),
          title: e.title,
          description: e.description || '',
          date: formatDateKey(e.start_datetime),
          categoryId: pickCategoryId(e),
          hashtags: Array.isArray(e.hashtags) ? e.hashtags : [],
          location: e.location || ''
        }));
        if (isMounted) setRealEvents(mapped);
      } catch (err) {
        // тихий фоллбек на моки
        if (isMounted) setRealEvents([]);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  function getEventsForDate(day: number | null, current: Date): MockEvent[] {
    if (!day) return [];
    const dateKey = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const all = [...realEvents, ...mockEvents];
    return all.filter((event: MockEvent) => event.date === dateKey);
  }

  function hashCode(s: string) {
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(31, h) + s.charCodeAt(i) | 0;
    }
    return h;
  }

  const handleDateClick = (day: number | null) => {
    if (!day) return;
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(clickedDate);
    const events = getEventsForDate(day, currentDate);
    if (events.length > 0) {
      setArchiveEvents(events);
      setShowEventsModal(true);
    }
  };

  const handleDateHover = (day: number | null, events: MockEvent[]) => {
    if (!day || events.length === 0) {
      setHoveredDate(null);
      return;
    }
    setHoveredDate({ day, events });
  };

  const handleExternalEventClick = (event: ExternalEvent) => {
    const mockEvent: MockEvent = {
      id: parseInt(event.id),
      title: event.title,
      description: event.description || '',
      date: event.start_date,
      categoryId: event.category || 'festival',
      hashtags: [],
      location: event.location?.address || ''
    };
    setSelectedEvent(mockEvent);
    setShowEventsModal(false);
  };

  const adaptMockEventToExternal = (event: MockEvent): ExternalEvent => ({
    id: event.id.toString(),
    title: event.title,
    description: event.description || '',
    start_date: event.date,
    end_date: event.date,
    location: { address: event.location || '' },
    source: 'local',
    category: event.categoryId,
    url: '',
    image_url: '',
    attendees_count: undefined,
    price: undefined,
    organizer: undefined
  });

  const handleViewAllEvents = () => {
    setShowEventsModal(true);
  };

  const navigateMonth = (direction: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
    setShowArchive(false);
  };

  const toggleFavorite = (event: MockEvent) => {
    if (!favorites) return;
    const id = event.id.toString();
    if (favorites.isEventFavorite(id)) {
      favorites.removeFavoriteEvent(id);
    } else {
      favorites.addFavoriteEvent({
        id,
        title: event.title,
        date: event.date,
        location: event.location || '',
        latitude: 0,
        longitude: 0,
        category: event.categoryId || 'other',
        purpose: 'personal',
        tags: [],
        visibility: 'private',
        usageCount: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }
  };

  const isFavorite = (event: MockEvent) => {
    if (!favorites) return false;
    return favorites.isEventFavorite(event.id.toString());
  };

  return (
    <div className="h-full w-full flex flex-col">
      <div className="flex gap-4 h-full">
        {/* Календарь - растянут на весь размер */}
        <div className={`${showArchive ? 'w-2/3' : 'w-full'} transition-all duration-300 h-full flex flex-col`}>
          <div className="shadow-lg rounded-xl deep-card h-full flex flex-col">
            <div className="p-4 flex-1 flex flex-col">
              {/* Заголовок календаря */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => navigateMonth(-1)}
                  className="hover:bg-gray-100 rounded-full p-2"
                  aria-label="Предыдущий месяц"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h2 className="text-xl font-bold text-gray-800">
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </h2>
                <button
                  onClick={() => navigateMonth(1)}
                  className="hover:bg-gray-100 rounded-full p-2"
                  aria-label="Следующий месяц"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Дни недели */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {weekDays.map((day) => (
                  <div key={day} className="text-center text-sm font-medium text-gray-600 py-1">
                    {day}
                  </div>
                ))}
              </div>

              {/* Дни месяца - растянуты на весь доступный размер */}
              <div className="grid grid-cols-7 gap-1 flex-1">
                {getDaysInMonth(currentDate).map((day, index) => {
                  const events = getEventsForDate(day, currentDate);
                  const hasEvents = events.length > 0;

                  return (
                    <div
                      key={index}
                      className={`min-h-20 p-1 border border-gray-200 rounded-lg cursor-pointer transition-all duration-200 relative ${
                        day ? 'hover:bg-gray-50' : ''
                      } ${hasEvents ? 'bg-blue-50' : ''}`}
                      onClick={() => handleDateClick(day)}
                      onMouseEnter={() => handleDateHover(day, events)}
                      onMouseLeave={() => setHoveredDate(null)}
                    >
                      {day && (
                        <>
                          <div className="text-base font-bold text-gray-700 mb-1">{day}</div>

                          {/* Внутри ячейки показываем до 3 событий */}
                          {hasEvents && (
                            <div className="space-y-1">
                              {events.slice(0, 3).map((event: MockEvent) => {
                                const category = getCategoryById(event.categoryId)!;
                                const Icon = (category?.icon as any) || PartyPopper;
                                const eventVisualClasses = getEventVisualClasses({
                                  isFavorite: isFavorite(event),
                                  isUserModified: false,
                                  usedInBlogs: false
                                });
                                return (
                                  <div 
                                    key={event.id} 
                                    className={`group relative cursor-pointer ${eventVisualClasses}`}
                                    onClick={() => handleExternalEventClick(adaptMockEventToExternal(event))}
                                  >
                                    <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg text-[9px] font-semibold text-white ${category?.color || 'bg-gray-500'} shadow-lg hover:shadow-xl transition-all duration-200 border border-white hover:scale-105`}
                                      title={event.title}
                                    >
                                      <Icon className="w-2.5 h-2.5" />
                                      <span className="truncate max-w-[70px]">{event.title}</span>
                                    </div>
                                  </div>
                                );
                              })}
                              {events.length > 3 && (
                                <div className="text-[9px] text-blue-600 font-bold">+{events.length - 3}</div>
                              )}
                            </div>
                          )}

                          {/* Мини-модальное окно при наведении */}
                          {hoveredDate && hoveredDate.day === day && (
                            <Suspense fallback={<div className="text-center p-2">Загрузка...</div>}>
                              <LazyEventPreviewTooltip
                                events={events.map(adaptMockEventToExternal)}
                                date={`${day} ${monthNames[currentDate.getMonth()]}`}
                                onEventClick={handleExternalEventClick}
                                onViewAll={handleViewAllEvents}
                              />
                            </Suspense>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Архив событий */}
        {showArchive && (
          <div className="w-1/3 transition-all duration-300">
            <div className="shadow-lg rounded-xl deep-card">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-800">
                    Архив событий
                  </h3>
                  <button
                    onClick={() => setShowArchive(false)}
                    className="hover:bg-gray-100 rounded-full p-2"
                    aria-label="Закрыть архив"
                  >
                    ✕
                  </button>
                </div>

                {selectedDate && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-600">
                      {selectedDate.toLocaleDateString('ru-RU', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                )}

                <div className="space-y-4">
                  {archiveEvents.length > 0 ? (
                    archiveEvents.map((event: MockEvent) => {
                      const category = getCategoryById(event.categoryId)!;
                      const IconComponent = (category?.icon as any) || PartyPopper;
                      const fav = isFavorite(event);
                      return (
                        <div key={event.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors duration-200">
                          <div className="flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-full ${category?.color || 'bg-gray-500'} flex items-center justify-center flex-shrink-0`}>
                              <IconComponent className="w-4 h-4 text-white" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                              <h4 className="font-medium text-gray-800 mb-1">{event.title}</h4>
                                <button
                                  className={`text-xs px-2 py-1 rounded border ${fav ? 'border-yellow-500 text-yellow-600' : 'border-gray-300 text-gray-600'} hover:bg-gray-50`}
                                  onClick={() => toggleFavorite(event)}
                                >
                                  {fav ? '★ В избранном' : '☆ В избранное'}
                                </button>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">{event.description}</p>
                              <div className="flex gap-2 mb-2">
                                {event.hashtags.map((tag: string, index: number) => (
                                  <span key={index} className="inline-block bg-gray-100 text-gray-600 rounded px-2 py-0.5 text-xs">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                              <div className="flex gap-2">
                                <button
                                  className="bg-blue-600 hover:bg-blue-700 text-white rounded px-2 py-1 flex items-center text-xs"
                                  onClick={() => {/* TODO: присоединение */}}
                                >
                                  <Users className="w-3 h-3 mr-1" />
                                  Присоединиться
                                </button>
                                <button
                                  className="border border-green-600 text-green-600 hover:bg-green-50 rounded px-2 py-1 flex items-center text-xs"
                                  onClick={() => {/* TODO: поделиться */}}
                                >
                                  <Share2 className="w-3 h-3 mr-1" />
                                  Поделиться
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p>На эту дату событий нет</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Модальное окно со списком событий */}
        <Suspense fallback={<div className="text-center p-4">Загрузка модального окна...</div>}>
          <LazyEventsListModal
            isOpen={showEventsModal}
            onClose={() => setShowEventsModal(false)}
                       events={archiveEvents.map(adaptMockEventToExternal)}
            date={selectedDate ? selectedDate.toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            }) : ''}
                       onEventClick={handleExternalEventClick}
          />
        </Suspense>

        {/* Детальная страница события */}
        {selectedEvent && (
          <Suspense fallback={<div className="text-center p-4">Загрузка деталей события...</div>}>
            <LazyEventDetailPage
              event={adaptMockEventToExternal(selectedEvent)}
              onClose={() => {
                setShowEventsModal(false);
                setSelectedEvent(null);
              }}
              onBack={() => {
                setShowEventsModal(false);
                setSelectedEvent(null);
                setShowEventsModal(true);
              }}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
};

export default TravelCalendar;
