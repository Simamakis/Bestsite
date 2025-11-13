import React, { useState } from 'react';
import { X, Calendar, Star, MessageCircle, Heart, Share2, Navigation, Bed, Utensils, MessageSquare, FileText, Map, PenSquare } from 'lucide-react';
import { ExternalEvent } from '../../services/externalEventsService';

interface EventDetailPageProps {
  event: ExternalEvent;
  onClose: () => void;
  onBack: () => void;
}

export const EventDetailPage: React.FC<EventDetailPageProps> = ({
  event,
  onClose,
  onBack
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'discussions' | 'routes' | 'blogs' | 'reviews' | 'join'>('overview');
  const [isFavorite, setIsFavorite] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleInviteToTravel = () => {
    };

  const tabs = [
    { id: 'overview', label: 'Обзор', icon: <FileText className="w-4 h-4" /> },
    { id: 'discussions', label: 'Обсуждения', icon: <MessageCircle className="w-4 h-4" /> },
    { id: 'routes', label: 'Маршруты', icon: <Map className="w-4 h-4" /> },
    { id: 'blogs', label: 'Блоги', icon: <PenSquare className="w-4 h-4" /> },
    { id: 'reviews', label: 'Отзывы', icon: <Star className="w-4 h-4" /> },
    { id: 'join', label: 'Присоединиться', icon: <MessageSquare className="w-4 h-4" /> }
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-transparent backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-auto max-h-[90vh] overflow-hidden">
        {/* Заголовок с градиентом */}
        <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button
                onClick={onBack}
                className="mr-3 p-2 rounded-full hover:bg-white/20 transition-colors"
              >
                <X className="w-5 h-5 rotate-45" />
              </button>
              <div>
                <h1 className="text-2xl font-bold line-clamp-1 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  {event.title}
                </h1>
                <p className="text-white/90 text-sm flex items-center">
                  {formatDate(event.start_date)}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsFavorite(!isFavorite)}
                className={`p-2 rounded-full transition-colors ${
                  isFavorite ? 'bg-white/20 text-white' : 'bg-white/20 hover:bg-white/30'
                }`}
                title={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
              >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors" title="Поделиться">
                <Share2 className="w-5 h-5" />
              </button>
              <button
                onClick={onClose}
                className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Табы */}
        <div className="border-b border-gray-200 bg-gray-50">
          <div className="flex space-x-1 px-6 py-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
                }`}
              >
                <span className="mr-2 inline-flex items-center">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Содержимое */}
        <div className="p-4">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Основная информация */}
              <div className="space-y-3">
                {/* Описание */}
                <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                  <h3 className="text-base font-semibold text-gray-900 mb-2">Описание события</h3>
                  <p className="text-gray-700 text-sm leading-relaxed">
                    {event.description || 'Исторический отель в центре Санкт-Петербурга. Номер класса люкс.'}
                  </p>
                </div>

                {/* Детали */}
                <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                  <h3 className="text-base font-semibold text-gray-900 mb-2">Детали</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Время начала</span>
                      <span className="text-sm font-medium text-gray-900">{formatDate(event.start_date)}</span>
                    </div>
                    
                    {event.location?.address && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Место проведения</span>
                        <span className="text-sm font-medium text-gray-900">{event.location.address}</span>
                      </div>
                    )}

                    {event.attendees_count && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Участники</span>
                        <span className="text-sm font-medium text-gray-900">{event.attendees_count} человек</span>
                      </div>
                    )}

                    {event.price && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Стоимость</span>
                        <span className="text-sm font-semibold text-green-600">{event.price}</span>
                      </div>
                    )}

                    {event.organizer && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Организатор</span>
                        <span className="text-sm font-medium text-gray-900">{event.organizer}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Источник</span>
                      <span className="text-sm font-medium text-gray-900 capitalize">{event.source}</span>
                    </div>
                  </div>
                </div>

                {/* Хэштеги */}
                <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                  <h3 className="text-base font-semibold text-gray-900 mb-2">Хэштеги</h3>
                  <div className="flex flex-wrap gap-1">
                    {['#культура', '#москва', '#фестиваль', '#искусство', '#творчество'].map((tag) => (
                      <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Боковая панель - правильно расположенные блоки */}
              <div className="grid grid-cols-2 gap-3">
                {/* 1. Как добраться - верхний левый */}
                <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                  <h3 className="text-base font-semibold text-gray-900 mb-2 flex items-center">
                    <Navigation className="w-4 h-4 text-gray-600 mr-2" />
                    Как добраться
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-600">Метро</span>
                      <span className="text-sm text-gray-900">Станция "Культурная" (5 мин пешком)</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-600">Автомобиль</span>
                      <span className="text-sm text-gray-900">Парковка рядом с местом проведения</span>
                    </div>
                  </div>
                </div>

                {/* 2. Где остановиться - верхний правый */}
                <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                  <h3 className="text-base font-semibold text-gray-900 mb-2 flex items-center">
                    <Bed className="w-4 h-4 text-gray-600 mr-2" />
                    Где остановиться
                  </h3>
                  <div className="space-y-2">
                    <div className="p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium text-gray-900">Отель "Культурный"</p>
                      <p className="text-xs text-gray-600">5 мин пешком • от 3000₽/ночь</p>
                    </div>
                    <div className="p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium text-gray-900">Хостел "Арт"</p>
                      <p className="text-xs text-gray-600">10 мин пешком • от 800₽/ночь</p>
                    </div>
                  </div>
                </div>

                {/* 3. Где поесть - нижний левый */}
                <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                  <h3 className="text-base font-semibold text-gray-900 mb-2 flex items-center">
                    <Utensils className="w-4 h-4 text-gray-600 mr-2" />
                    Где поесть
                  </h3>
                  <div className="space-y-2">
                    <div className="p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium text-gray-900">Кафе "Вкусное"</p>
                      <p className="text-xs text-gray-600">3 мин пешком • Кухня: русская</p>
                    </div>
                    <div className="p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium text-gray-900">Ресторан "Элегант"</p>
                      <p className="text-xs text-gray-600">7 мин пешком • Кухня: европейская</p>
                    </div>
                  </div>
                </div>

                {/* 4. Что посмотреть - нижний правый */}
                <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                  <h3 className="text-base font-semibold text-gray-900 mb-2 flex items-center">
                    <Star className="w-4 h-4 text-gray-600 mr-2" />
                    Что посмотреть
                  </h3>
                  <div className="space-y-2">
                    <div className="p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium text-gray-900">Дворцовая площадь</p>
                      <p className="text-xs text-gray-600">10 мин пешком • Главная площадь города</p>
                    </div>
                    <div className="p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium text-gray-900">Эрмитаж</p>
                      <p className="text-xs text-gray-600">15 мин пешком • Крупнейший музей России</p>
                    </div>
                    <div className="p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium text-gray-900">Невский проспект</p>
                      <p className="text-xs text-gray-600">5 мин пешком • Главная улица города</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'discussions' && (
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 mb-3">Обсуждения</h3>
              <div className="text-center py-6 text-gray-500">
                <MessageCircle className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium">Обсуждения пока не созданы</p>
                <p className="text-xs">Будьте первым, кто начнет обсуждение!</p>
                <button className="mt-2 px-3 py-1.5 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 transition-colors">
                  Создать обсуждение
                </button>
              </div>
            </div>
          )}

          {activeTab === 'routes' && (
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 mb-3">Маршруты</h3>
              <div className="text-center py-6 text-gray-500">
                <Map className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium">Маршруты пока не созданы</p>
                <p className="text-xs">Создайте маршрут для этого события!</p>
                <button className="mt-2 px-3 py-1.5 bg-green-600 text-white rounded text-xs hover:bg-green-700 transition-colors">
                  Создать маршрут
                </button>
              </div>
            </div>
          )}

          {activeTab === 'blogs' && (
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 mb-3">Блоги</h3>
              <div className="text-center py-6 text-gray-500">
                <PenSquare className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium">Блоги пока не созданы</p>
                <p className="text-xs">Напишите о своем опыте!</p>
                <button className="mt-2 px-3 py-1.5 bg-purple-600 text-white rounded text-xs hover:bg-purple-700 transition-colors">
                  Написать блог
                </button>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 mb-3">Отзывы</h3>
              <div className="text-center py-6 text-gray-500">
                <Star className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium">Отзывы пока не оставлены</p>
                <p className="text-xs">Оставьте свой отзыв о событии!</p>
                <button className="mt-2 px-3 py-1.5 bg-yellow-600 text-white rounded text-xs hover:bg-yellow-700 transition-colors">
                  Оставить отзыв
                </button>
              </div>
            </div>
          )}

          {activeTab === 'join' && (
            <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 mb-3">Присоединиться к событию</h3>
              <div className="text-center py-6 text-gray-500">
                <MessageSquare className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium">Присоединяйтесь к обсуждению!</p>
                <p className="text-xs">Создайте чат-комнату для этого события</p>
                <button 
                  onClick={handleInviteToTravel}
                  className="mt-2 px-3 py-1.5 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 transition-colors"
                >
                  Создать чат-комнату
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
