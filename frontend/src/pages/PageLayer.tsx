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
// Posts загружается лениво для оптимизации
const Posts = React.lazy(() => import('./Posts'));
import { FEATURES } from '../config/features';

interface PageLayerProps {
  side: 'left' | 'right';
  active?: string | null;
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
  'feed', 'posts', 'friends', 'test'
];

const PageLayer: React.FC<PageLayerProps> = ({ side, active }) => {
  console.log('📱 PageLayer render:', { side, active });
  
  // Мемоизируем компонент для предотвращения повторных загрузок
  const ActiveComponent = useMemo(() => {
    console.log('🔄 ActiveComponent memo:', active);
    return active ? PAGES[active as keyof typeof PAGES] : null;
  }, [active]);
  
  // Проверяем, что активная страница относится к нужной стороне
  const isValidPage = useMemo(() => {
    return active && (
      (side === 'left' && leftPages.includes(active)) || 
      (side === 'right' && rightPages.includes(active))
    );
  }, [active, side]);
  
  return (
    <div className="h-full w-full flex flex-col">
      {isValidPage && ActiveComponent && (
        <div
          className="flex-1 w-full h-full"
          style={{ 
            width: '100%', 
            height: '100%',
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* Все компоненты загружаются лениво, используем Suspense */}
          <Suspense fallback={
            <div className="h-full w-full flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <div className="text-gray-500">Загрузка...</div>
              </div>
            </div>
          }>
            <ActiveComponent />
          </Suspense>
        </div>
      )}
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