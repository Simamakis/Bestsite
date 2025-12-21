import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import SideContentPanel from '../components/SideContentPanel';
import GuestIndicator from '../components/GuestIndicator';
import { useLayoutState } from '../contexts/LayoutContext';
import { useContentStore } from '../stores/contentStore';
import PageLayer from '../pages/PageLayer';
// import AppRoutes from '../routes';

const SOLO_ROUTES: string[] = []; // Страницы которые открываются на полный экран (блог обрабатывается отдельно)

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const layoutContext = useLayoutState();
  
  // Используем store для получения состояния панелей
  const leftContent = useContentStore((state) => state.leftContent);
  const rightContent = useContentStore((state) => state.rightContent);
  const isMobile = useContentStore((state) => state.isMobile);
  const resetAllPanels = useContentStore((state) => state.resetAllPanels);
  const openRightPanel = useContentStore((state) => state.openRightPanel);
  
  // Определяем страницы, которые НЕ участвуют в двухоконном режиме
  // Эти страницы должны сбрасывать панели и показывать children напрямую
  const soloPages = ['/centre', '/pro', '/partners', '/admin', '/test', '/legal'];
  const isSoloPage = soloPages.some(path => location.pathname.startsWith(path));
  
  
  // КРИТИЧНО: Используем useRef для предотвращения двойных обновлений
  const lastPathnameRef = React.useRef<string>('');
  const isUpdatingRef = React.useRef(false);

  // Сбрасываем панели при переходе на solo-страницы
  useEffect(() => {
    // Предотвращаем двойные обновления
    if (isUpdatingRef.current) {
      return;
    }
    
    // Если pathname не изменился - не обновляем
    if (lastPathnameRef.current === location.pathname) {
      return;
    }
    
    lastPathnameRef.current = location.pathname;
    isUpdatingRef.current = true;
    
    if (isSoloPage) {
      resetAllPanels();
    } else if (!rightContent && !leftContent) {
      // При уходе с solo-страницы восстанавливаем посты
      openRightPanel('posts');
    }
    
    // Сбрасываем флаг через небольшую задержку
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 100);
  }, [isSoloPage, location.pathname, resetAllPanels, openRightPanel, rightContent, leftContent]);
  
  // КРИТИЧНО: MainLayout читает состояние ТОЛЬКО из store
  // НЕ используем pathname для определения контента - только store!
  // Управление состоянием происходит через Sidebar и store
  
  if (isSoloPage) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          {children}
        </div>
        <SideContentPanel />
        <GuestIndicator />
      </div>
    );
  }

  // КРИТИЧНО: ВСЕГДА используем единый контейнер для панелей
  // Это предотвращает перемонтирование компонентов при переключении режимов
  // Эффект "штор" - компоненты остаются в DOM, меняется только их видимость и размер
  // Посты НЕ перемонтируются при открытии карты - они просто "сдвигаются" вправо
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-row h-screen relative overflow-hidden" style={{ 
        background: `
          radial-gradient(circle at 25% 50%, #E3EAFF 0%, #E8EFFF 25%, #F0F4FF 50%),
          radial-gradient(circle at 75% 50%, #F0F4FF 0%, #E8EFFF 25%, #E3EAFF 50%),
          linear-gradient(135deg, #E3EAFF 0%, #F0F4FF 100%)
        `,
        backgroundBlendMode: 'overlay'
      }}>
        {/* КРИТИЧНО: ВСЕГДА монтируем обе панели в DOM, меняется только их видимость и размер */}
        {/* Это гарантирует, что компоненты монтируются сразу при изменении active */}
        {/* Левая панель - всегда в DOM */}
        <div 
          className="h-full absolute top-0 left-0 transition-all duration-300 ease-in-out"
          style={{ 
            width: leftContent && rightContent ? '60%' : leftContent ? '100%' : '0%',
            visibility: leftContent ? 'visible' : 'hidden',
            zIndex: leftContent ? 1 : 0,
            background: '#e8e8e8',
            overflow: 'hidden',
            pointerEvents: leftContent ? 'auto' : 'none',
          }}
        >
          <PageLayer side="left" />
        </div>
        
        {/* Правая панель - всегда в DOM */}
        {/* КРИТИЧНО: Используем только store, не pathname! */}
        <div 
          className="h-full absolute top-0 transition-all duration-300 ease-in-out"
          style={{ 
            left: leftContent && rightContent ? '60%' : '0%',
            width: rightContent && leftContent ? '40%' : rightContent ? '100%' : '0%',
            visibility: rightContent ? 'visible' : 'hidden',
            zIndex: rightContent ? 1 : 0,
            background: '#e8e8e8',
            overflow: 'hidden',
            pointerEvents: rightContent ? 'auto' : 'none',
          }}
        >
          <PageLayer side="right" />
        </div>
        </div>
      <SideContentPanel />
      <GuestIndicator />
    </div>
  );

  // КРИТИЧНО: НЕ принудительно открываем посты
  // LayoutContext уже имеет посты по умолчанию, Sidebar управляет состоянием
  
  // Все режимы обрабатываются единым контейнером выше
  // Это предотвращает перемонтирование компонентов
};

export default MainLayout;