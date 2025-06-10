import React from 'react';
import Sidebar from '../components/Sidebar';
import { useLayoutState } from '../contexts/LayoutContext';
import Map from '../pages/Map';
import Chat from '../components/Chat';

// Временные компоненты для демонстрации
const Calendar = () => (
  <div className="h-full flex items-center justify-center bg-white rounded-xl">
    <p className="text-lg text-gray-600">Здесь будет календарь</p>
  </div>
);

const Planner = () => (
  <div className="h-full flex items-center justify-center bg-white rounded-xl">
    <p className="text-lg text-gray-600">Здесь будет планировщик маршрутов</p>
  </div>
);

const Feed = () => (
  <div className="h-full flex items-center justify-center bg-white rounded-xl">
    <p className="text-lg text-gray-600">Здесь будет лента активности</p>
  </div>
);

const Blogs = () => (
  <div className="h-full flex items-center justify-center bg-white rounded-xl">
    <p className="text-lg text-gray-600">Здесь будет список блогов</p>
  </div>
);

// Временный компонент для страниц в разработке
const TempPage: React.FC<{ title: string }> = ({ title }) => (
  <div className="h-full flex items-center justify-center">
    <div className="text-center">
      <h1 className="text-2xl font-bold text-primary mb-4">{title}</h1>
      <p className="text-gray-600">Страница в разработке...</p>
    </div>
  </div>
);

const MainLayout: React.FC = () => {
  const { leftContent, rightContent } = useLayoutState();

  // Получаем компонент по ID
  const getContentComponent = (id: string | null) => {
    switch (id) {
      case 'map':
        return <Map />;
      case 'calendar':
        return <Calendar />;
      case 'planner':
        return <TempPage title="Планировщик" />;
      case 'chat':
        return <Chat />;
      case 'feed':
        return <Feed />;
      case 'blogs':
        return <TempPage title="Блоги" />;
      default:
        return null;
    }
  };

  // Определяем ширину левой колонки
  const getLeftColumnWidth = () => {
    if (!leftContent) return '0';
    if (!rightContent) return '100%';
    return '60%';
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      
      <div className="flex-1 flex ml-sidebar mt-[70px]">
        {/* Левая колонка */}
        {leftContent && (
          <div
            style={{ width: getLeftColumnWidth() }}
            className="transition-all duration-300"
          >
            <div className="h-screen p-6">
              {getContentComponent(leftContent)}
            </div>
          </div>
        )}

        {/* Правая колонка */}
        {rightContent && (
          <div
            className={`flex-1 bg-white border-l border-gray-200 transition-all duration-300 ${
              !leftContent ? 'w-full' : ''
            }`}
          >
            <div className="h-screen p-6">
              {getContentComponent(rightContent)}
            </div>
          </div>
        )}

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
};

export default MainLayout; 