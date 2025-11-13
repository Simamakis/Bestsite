import React, { useState, useEffect } from 'react';
import ModerationService, { ContentData, ModerationResult } from '../../services/moderationService';
import ModerationStats from '../Moderation/ModerationStats';
import { markActionAsApproved } from '../../services/guestActionsService';

interface PendingContent {
  id: string;
  type: 'chat' | 'blog' | 'comment' | 'review';
  content: string;
  author: string;
  timestamp: string;
  location?: string;
  moderationResult?: ModerationResult;
}

const ModerationPanel: React.FC = () => {
  const [pendingContent, setPendingContent] = useState<PendingContent[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [, setStats] = useState({
    totalChecked: 0,
    approved: 0,
    hidden: 0,
    reviewed: 0,
    blocked: 0,
    spamDetected: 0,
    fakeReviews: 0
  });
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'spam' | 'inappropriate' | 'fake'>('all');

  // Загрузка тестовых данных
  useEffect(() => {
    loadTestData();
    loadStats();
  }, []);

  const loadTestData = () => {
    const testData: PendingContent[] = [
      {
        id: '1',
        type: 'review',
        content: 'Отличный отель! Прекрасный сервис! Всем рекомендую! Лучший в городе! Невероятно! Потрясающе! 5 звезд!',
        author: 'user123',
        timestamp: new Date().toISOString(),
        location: 'Москва'
      },
      {
        id: '2',
        type: 'chat',
        content: 'Купить дешевые билеты в Турцию! Скидка 50%! Заказать тур прямо сейчас! http://spam-site.ru',
        author: 'spammer456',
        timestamp: new Date().toISOString()
      },
      {
        id: '3',
        type: 'blog',
        content: 'Сегодня посетил прекрасный музей в центре города. Экспозиция очень интересная, особенно зал с древними артефактами. Персонал дружелюбный, цены приемлемые. Рекомендую всем любителям истории.',
        author: 'traveler789',
        timestamp: new Date().toISOString(),
        location: 'Санкт-Петербург'
      },
      {
        id: '4',
        type: 'comment',
        content: 'Это фейк! Обман! Мошенничество! Не верьте этому отзыву!',
        author: 'hater101',
        timestamp: new Date().toISOString()
      }
    ];

    setPendingContent(testData);
  };

  const loadStats = async () => {
    try {
      const moderationStats = await ModerationService.getModerationStats();
      setStats(moderationStats);
    } catch (error) {
      }
  };

  const handleAutoModerate = async (item: PendingContent) => {
    setIsProcessing(true);
    
    try {
      const contentData: ContentData = {
        text: item.content,
        type: item.type,
        userId: item.author,
        location: item.location,
        timestamp: new Date(item.timestamp)
      };

      const result = await ModerationService.moderateContent(contentData);
      
      // Обновляем элемент с результатом модерации
      setPendingContent(prev => prev.map(p => 
        p.id === item.id 
          ? { ...p, moderationResult: result }
          : p
      ));

      // Обновляем статистику
      await loadStats();

    } catch (error) {
      } finally {
      setIsProcessing(false);
    }
  };

  const handleManualAction = async (itemId: string, action: 'approve' | 'hide' | 'block') => {
    // Обновляем статистику через сервис
    await ModerationService.updateStats(action);
    
    // Если контент одобрен, отмечаем действие гостя как одобренное
    if (action === 'approve') {
      try {
        const item = pendingContent.find(p => p.id === itemId);
        if (item) {
          // Определяем тип действия
          let actionType: 'post' | 'marker' | 'route' | null = null;
          if (item.type === 'blog') actionType = 'post';
          // TODO: Добавить определение для marker и route
          
          if (actionType) {
            // Используем itemId как contentId (в реальности нужно получать из БД)
            markActionAsApproved(itemId, actionType);
            
            // Также отправляем на backend
            try {
              await fetch('/api/gamification/guest-actions/approve', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({
                  contentId: itemId,
                  actionType,
                }),
              });
            } catch (error) {
              console.warn('Failed to notify backend about approval:', error);
            }
          }
        }
      } catch (error) {
        console.error('Failed to mark guest action as approved:', error);
      }
    }
    
    // Удаляем элемент из списка
    setPendingContent(prev => prev.filter(p => p.id !== itemId));
    
    // Перезагружаем статистику
    await loadStats();
  };

  const filteredContent = pendingContent.filter(item => {
    if (selectedFilter === 'all') return true;
    return item.moderationResult?.category === selectedFilter;
  });

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'spam': return 'bg-red-100 text-red-800 border-red-200';
      case 'inappropriate': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'fake': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'safe': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'spam': return 'fas fa-ban';
      case 'inappropriate': return 'fas fa-exclamation-triangle';
      case 'fake': return 'fas fa-user-secret';
      case 'safe': return 'fas fa-check-circle';
      default: return 'fas fa-question-circle';
    }
  };

  return (
    <div className="w-full h-full max-w-none">
      {/* Заголовок */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Панель модерации контента
        </h1>
        <p className="text-gray-600">
          Автоматическая и ручная модерация контента travel-сообщества
        </p>
      </div>

      {/* Статистика */}
      <ModerationStats className="mb-8" />

      {/* Фильтры */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-800">Очередь модерации</h2>
          <div className="flex space-x-2">
            {[
              { key: 'all', label: 'Все', icon: 'fas fa-list' },
              { key: 'spam', label: 'Спам', icon: 'fas fa-ban' },
              { key: 'inappropriate', label: 'Неподходящий', icon: 'fas fa-exclamation-triangle' },
              { key: 'fake', label: 'Фейки', icon: 'fas fa-user-secret' }
            ].map(filter => (
              <button
                key={filter.key}
                onClick={() => setSelectedFilter(filter.key as any)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  selectedFilter === filter.key
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <i className={`${filter.icon} mr-2`}></i>
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-sm text-gray-600">
          Показано {filteredContent.length} из {pendingContent.length} элементов
        </div>
      </div>

      {/* Список контента */}
      <div className="space-y-6">
        {filteredContent.map(item => (
          <div key={item.id} className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center space-x-3">
                <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                  item.type === 'chat' ? 'bg-blue-100 text-blue-800' :
                  item.type === 'blog' ? 'bg-purple-100 text-purple-800' :
                  item.type === 'comment' ? 'bg-green-100 text-green-800' :
                  'bg-orange-100 text-orange-800'
                }`}>
                  {item.type === 'chat' ? 'Чат' : 
                   item.type === 'blog' ? 'Блог' : 
                   item.type === 'comment' ? 'Комментарий' : 'Отзыв'}
                </div>
                
                <span className="text-sm font-medium text-gray-700">
                  {item.author}
                </span>
                
                {item.location && (
                  <span className="text-xs text-gray-500 flex items-center">
                    <i className="fas fa-map-marker-alt mr-1"></i>
                    {item.location}
                  </span>
                )}
              </div>
              
              <span className="text-xs text-gray-500">
                {new Date(item.timestamp).toLocaleString('ru-RU')}
              </span>
            </div>

            <div className="mb-4">
              <p className="text-gray-800 leading-relaxed text-sm break-words">
                {item.content}
              </p>
            </div>

            {/* Результат модерации */}
            {item.moderationResult && (
              <div className={`mb-4 p-3 rounded-lg border ${getCategoryColor(item.moderationResult.category)}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <i className={`${getCategoryIcon(item.moderationResult.category)} mr-2`}></i>
                    <span className="font-medium">
                      {item.moderationResult.category === 'spam' ? 'Спам' :
                       item.moderationResult.category === 'inappropriate' ? 'Неподходящий контент' :
                       item.moderationResult.category === 'fake' ? 'Подозрение на фейк' : 'Безопасный контент'}
                    </span>
                  </div>
                  <span className="text-sm">
                    Уверенность: {Math.round(item.moderationResult.confidence * 100)}%
                  </span>
                </div>
                
                {item.moderationResult.issues.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium mb-1">Проблемы:</p>
                    <ul className="text-sm space-y-1">
                      {item.moderationResult.issues.map((issue, index) => (
                        <li key={index} className="flex items-start">
                          <i className="fas fa-exclamation-circle text-xs mt-1 mr-2"></i>
                          {issue}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {item.moderationResult.suggestions.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium mb-1">Рекомендации:</p>
                    <ul className="text-sm space-y-1">
                      {item.moderationResult.suggestions.map((suggestion, index) => (
                        <li key={index} className="flex items-start">
                          <i className="fas fa-lightbulb text-xs mt-1 mr-2"></i>
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Действия */}
            <div className="flex justify-end space-x-2">
              {!item.moderationResult ? (
                <button
                  onClick={() => handleAutoModerate(item)}
                  disabled={isProcessing}
                  className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 disabled:opacity-50 flex items-center space-x-2"
                >
                  {isProcessing ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i>
                      <span>Проверяю...</span>
                    </>
                  ) : (
                    <>
                      <i className="fas fa-robot"></i>
                      <span>Авто-проверка</span>
                    </>
                  )}
                </button>
              ) : (
                <>
                  <button
                    onClick={() => handleManualAction(item.id, 'approve')}
                    className="bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600"
                  >
                    <i className="fas fa-check mr-2"></i>
                    Одобрить
                  </button>
                  
                  <button
                    onClick={() => handleManualAction(item.id, 'hide')}
                    className="bg-yellow-500 text-white px-4 py-2 rounded-md hover:bg-yellow-600"
                  >
                    <i className="fas fa-eye-slash mr-2"></i>
                    Скрыть
                  </button>
                  
                  <button
                    onClick={() => handleManualAction(item.id, 'block')}
                    className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600"
                  >
                    <i className="fas fa-ban mr-2"></i>
                    Заблокировать
                  </button>
                </>
              )}
            </div>
          </div>
        ))}

        {filteredContent.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <i className="fas fa-check-circle text-4xl text-green-500 mb-4"></i>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Очередь пуста!
            </h3>
            <p className="text-gray-600">
              Все контент прошел модерацию. Отличная работа!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ModerationPanel;
