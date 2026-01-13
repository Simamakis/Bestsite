// DynamicLayout.tsx
import React, { useState } from 'react';
import { SidePanel } from '../UI/SidePanel';
import './DynamicLayout.css';

// Типы для основного и бокового контента
type MainView = 'posts' | 'planner' | 'map' | 'activity';
type SidePanelContent = 'posts' | 'activity' | null;

interface DynamicLayoutProps {
  children: React.ReactNode;
}

const DynamicLayout: React.FC<DynamicLayoutProps> = ({ children }) => {
  const [mainView, setMainView] = useState<MainView>('posts');
  const [sidePanelContent, setSidePanelContent] = useState<SidePanelContent>(null);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);

  // Функция для перехода на новую основную страницу с сохранением предыдущей в панели
  const navigateTo = (view: MainView) => {
    // Если уже открыто то же самое — просто закрываем панель
    if (mainView === view && sidePanelOpen) {
      setSidePanelOpen(false);
      return;
    }

    // Сохраняем текущий mainView как контент для панели
    // Исключаем map, так как она будет работать как фон
    if (mainView !== 'map') {
      setSidePanelContent(mainView as SidePanelContent);
    }
    
    // Устанавливаем новое основное представление
    setMainView(view);
    
    // Открываем панель, если предыдущий контент не null
    if (mainView !== 'map') {
      setSidePanelOpen(true);
    }
  };

  // Закрытие боковой панели
  const closeSidePanel = () => {
    setSidePanelOpen(false);
  };

  // Получаем заголовок для панели
  const getPanelTitle = (): string => {
    switch (sidePanelContent) {
      case 'posts': return 'Мои посты';
      case 'activity': return 'Лента активности';
      default: return '';
    }
  };

  return (
    <div className="dynamic-layout">
      {/* Основное окно */}
      <main className="main-view" data-view={mainView}>
        {children}
      </main>

      {/* Боковая панель */}
      <SidePanel
        isOpen={sidePanelOpen}
        onClose={closeSidePanel}
        title={getPanelTitle()}
      >
        {/* Контент будет подставляться динамически через children */}
      </SidePanel>

      {/* Контекст для навигации (можно использовать через Context или передавать пропсами) */}
      <div style={{ display: 'none' }} data-layout-state>
        {{ mainView, sidePanelContent, sidePanelOpen }}
      </div>
    </div>
  );
};

export default DynamicLayout;