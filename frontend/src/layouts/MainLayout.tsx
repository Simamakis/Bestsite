import React, { useMemo, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import { useLayoutState } from '../contexts/LayoutContext';
import Map from '../pages/Map';
import Planner from '../pages/Planner';
import Chat from '../components/Chat';

// Временные компоненты для демонстрации
const CalendarTemp = () => (
  <div className="h-full flex items-center justify-center bg-white rounded-xl">
    <p className="text-lg text-gray-600">Здесь будет календарь</p>
  </div>
);

const FeedTemp = () => (
  <div className="h-full flex items-center justify-center bg-white rounded-xl">
    <p className="text-lg text-gray-600">Здесь будет лента активности</p>
  </div>
);

const BlogsTemp = () => (
  <div className="h-full flex items-center justify-center bg-white rounded-xl">
    <p className="text-lg text-gray-600">Здесь будет список блогов</p>
  </div>
);

// Временный компонент для страниц в разработке

// MODIFIED: Wrapped MainLayout component in React.memo
const MainLayout: React.FC = React.memo(() => {
  const { leftContent, rightContent } = useLayoutState();

  // MODIFIED: Memoized contentComponents
  const contentComponents = useMemo(() => ({
    map: <Map />,
    calendar: <CalendarTemp />,
    planner: <Planner />,
    chat: <Chat />,
    feed: <FeedTemp />,
    blogs: <BlogsTemp />
  }), []);

  // MODIFIED: Memoized getContentComponent
  const getContentComponent = useCallback((id: string | null) => {
    return id ? contentComponents[id as keyof typeof contentComponents] : null;
  }, [contentComponents]);

  // Определяем ширину левой колонки
  // MODIFIED: Memoized getLeftColumnWidth
  const getLeftColumnWidth = useCallback(() => {
    if (!leftContent) return '0';
    if (!rightContent) return '100%';
    return '60%';
  }, [leftContent, rightContent]);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      
      <div className="flex-1 flex ml-sidebar mt-[70px]">
        {/* Левая колонка */}
        <div
          style={{ width: getLeftColumnWidth() }}
          className={`transition-all duration-300 ${!leftContent ? 'hidden' : ''}`}
        >
          <div className="h-screen p-6">
            {getContentComponent(leftContent)}
          </div>
        </div>

        {/* Правая колонка */}
        <div
          className={`flex-1 bg-white border-l border-gray-200 transition-all duration-300 ${
            !leftContent && !rightContent ? 'w-full' : '' // Если левая колонка не активна, правая занимает всю ширину
          } ${!rightContent ? 'hidden' : ''}`}
        >
          <div className="h-screen p-6">
            {getContentComponent(rightContent)}
          </div>
        </div>

        {/* Заглушка, если ничего не выбрано */}
        {!leftContent && !rightContent && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <i className="fas fa-compass text-6xl text-primary/20 mb-4"></i>
              <h2 className="text-2xl font-bold text-primary mb-2">
                Добро пожаловать в Horizon Explorer
              </h2>
              <p className="text-gray-600">
                Выберите компонент из меню слева для начала работы
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default MainLayout; 