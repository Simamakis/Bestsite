import React from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import SideContentPanel from '../components/SideContentPanel';
import GuestIndicator from '../components/GuestIndicator';
import { useLayoutState } from '../contexts/LayoutContext';
import PageLayer from '../pages/PageLayer';
// import AppRoutes from '../routes';

const SOLO_ROUTES: string[] = []; // Страницы которые открываются на полный экран (блог обрабатывается отдельно)

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const layoutContext = useLayoutState();
  
  // Панели управляются только через Sidebar

  // useLayoutState() всегда возвращает объект (даже заглушку), так что не блокируем рендеринг
  // if (!layoutContext) {
  //   return (
  //     <div className="min-h-screen flex items-center justify-center">
  //       <div className="text-center">
  //         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
  //         <p className="text-gray-600">Загрузка макета...</p>
  //       </div>
  //     </div>
  //   );
  // }

  const { leftContent, rightContent } = layoutContext || { leftContent: null, rightContent: null };
  
  // Если мы на главной странице или /posts, всегда показываем children (Posts) напрямую
  // Это гарантирует, что Posts загрузится сразу при открытии приложения
  const isMainPage = location.pathname === '/' || location.pathname === '/posts';
  
  console.log('🏗️ MainLayout: pathname=', location.pathname, 'isMainPage=', isMainPage, 'leftContent=', leftContent, 'rightContent=', rightContent);
  
  // Режим разбиения/одиночный по состоянию панелей
  // НО на главной странице всегда показываем children, чтобы Posts загрузился сразу
  if ((leftContent || rightContent) && !isMainPage) {
    console.log('📱 MainLayout: Показываем режим панелей');
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-row h-screen" style={{ 
          background: `
            radial-gradient(circle at 25% 50%, #E3EAFF 0%, #E8EFFF 25%, #F0F4FF 50%),
            radial-gradient(circle at 75% 50%, #F0F4FF 0%, #E8EFFF 25%, #E3EAFF 50%),
            linear-gradient(135deg, #E3EAFF 0%, #F0F4FF 100%)
          `,
          backgroundBlendMode: 'overlay'
        }}>
          {/* Когда обе панели активны - делим экран */}
          {leftContent && rightContent && (
            <>
              {/* Левая панель */}
              <div className="w-3/5 h-full" style={{ 
                margin: '0',
                background: '#e8e8e8'
              }}>
                <PageLayer side="left" active={leftContent} />
              </div>
              {/* Правая панель */}
              <div className="w-2/5 h-full" style={{ 
                margin: '0',
                background: '#e8e8e8'
              }}>
                <PageLayer side="right" active={rightContent} />
              </div>
            </>
          )}
          
          {/* Когда активна только одна сторона — показываем выбранный контент на полный экран */}
          {leftContent && !rightContent && (
            <div className="w-full h-full" style={{ margin: '0', background: '#e8e8e8' }}>
              <PageLayer side="left" active={leftContent} />
            </div>
          )}
          {!leftContent && rightContent && (
            <div className="w-full h-full" style={{ margin: '0', background: '#e8e8e8' }}>
              <PageLayer side="right" active={rightContent} />
            </div>
          )}
        </div>
        <SideContentPanel />
        <GuestIndicator />
      </div>
    );
  }

  // Обычный режим - показываем children (Posts для главной страницы)
  // На главной странице это гарантирует, что Posts загрузится сразу
  console.log('📄 MainLayout: Показываем children (обычный режим)');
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
};

export default MainLayout;