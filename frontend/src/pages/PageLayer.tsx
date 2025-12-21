import React, { Suspense, useMemo } from 'react';
import { 
  LazyMap, 
  LazyPlanner, 
  LazyActivity, 
  LazyChat, 
  // LazyBlog отключен - блоги не используются 
  LazyCalendar, 
  LazyFriends,
  LazyTest
} from '../components/LazyComponents';
// КРИТИЧНО: Posts загружается СТАТИЧЕСКИ для немедленной загрузки при открытии проекта
// Это гарантирует, что посты загружаются сразу, без ожидания lazy loading
import Posts from './Posts';
import { FEATURES } from '../config/features';
import { useContentStore, ContentType } from '../stores/contentStore';

interface PageLayerProps {
  side: 'left' | 'right';
}

const PAGES = {
  map: LazyMap,
  planner: LazyPlanner,
  calendar: LazyCalendar,
  posts: Posts, // Posts загружается лениво
  ...(FEATURES.CHAT_ENABLED ? { chat: LazyChat } : {}),
  feed: LazyActivity,
  // blogs отключены - используем только posts
  friends: LazyFriends,
  test: LazyTest,
} as const;

const leftPages = ['map', 'planner', 'calendar'];
const rightPages = [
  ...(FEATURES.CHAT_ENABLED ? ['chat'] as const : []),
  'feed', 'posts', 'friends', 'test', 'calendar'
];

// КРИТИЧНО: Кэш для загруженных компонентов - предотвращает повторную загрузку
const loadedComponentsCache = new Map<string, React.ComponentType<any>>();

const PageLayer: React.FC<PageLayerProps> = ({ side }) => {
  // КРИТИЧНО: Используем ТОЛЬКО store, не props!
  const storeLeftContent = useContentStore((state) => state.leftContent);
  const storeRightContent = useContentStore((state) => state.rightContent);
  
  // Определяем активный контент ТОЛЬКО из store
  const effectiveActive = side === 'left' ? storeLeftContent : storeRightContent;
  
  
  // КРИТИЧНО: Монтируем ВСЕ компоненты для этой стороны, но показываем только активный
  // Это предотвращает перемонтирование и сохраняет состояние
  const allPagesForSide = useMemo(() => {
    return side === 'left' ? leftPages : rightPages;
  }, [side]);
  
  // Проверяем, что активная страница относится к нужной стороне
  const isValidPage = useMemo(() => {
    return effectiveActive && (
      (side === 'left' && leftPages.includes(effectiveActive)) || 
      (side === 'right' && rightPages.includes(effectiveActive))
    );
  }, [effectiveActive, side]);
  
  // КРИТИЧНО: Монтируем все компоненты для этой стороны, но показываем только активный
  // Это предотвращает перемонтирование и сохраняет состояние при переключении
  // ВАЖНО: Все компоненты монтируются сразу, чтобы lazy loading начал работать
  return (
    <div className="h-full w-full flex flex-col relative">
      {allPagesForSide.map((pageId) => {
        const PageComponent = PAGES[pageId as keyof typeof PAGES];
        if (!PageComponent) return null;
        
        const isActive = effectiveActive === pageId;
        
        return (
        <div
            key={pageId}
            className="absolute inset-0"
          style={{ 
              visibility: isActive ? 'visible' : 'hidden',
              position: isActive ? 'relative' : 'absolute',
            width: '100%', 
            height: '100%',
              pointerEvents: isActive ? 'auto' : 'none',
              zIndex: isActive ? 1 : 0,
              // КРИТИЧНО: Убираем display: none, чтобы компоненты могли загружаться
              // Используем только visibility для скрытия, но DOM элемент остается
            }}
        >
          {/* КРИТИЧНО: Posts загружается СТАТИЧЕСКИ, без Suspense - для немедленной загрузки */}
            {pageId === 'posts' ? (
              <PageComponent />
          ) : (
              <Suspense 
                key={`suspense-${pageId}`}
                fallback={
              <div className="h-full w-full flex items-center justify-center bg-gray-50">
              <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <div className="text-gray-600 text-lg">Загрузка {pageId}...</div>
              </div>
            </div>
                }
              >
                {/* КРИТИЧНО: Компонент монтируется даже когда скрыт, чтобы lazy loading начал работать */}
                <div style={{ width: '100%', height: '100%' }}>
                  <PageComponent />
                </div>
          </Suspense>
          )}
        </div>
        );
      })}
      
      {/* Показываем сообщение, если нет активной страницы */}
      {!isValidPage && (
        <div className="h-full w-full flex items-center justify-center bg-gray-100">
          <div className="text-gray-500">
            {side === 'left' ? 'Левая панель неактивна' : 'Правая панель неактивна'}
          </div>
        </div>
      )}
    </div>
  );
};

export default PageLayer;