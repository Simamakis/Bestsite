import React, { Suspense, ComponentType, LazyExoticComponent } from 'react';
import { useIsMobile } from '../../hooks/use-mobile';
import ErrorBoundary from '../ErrorBoundary';

// Компонент загрузки для десктопной версии
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-gray-600">Загрузка...</p>
    </div>
  </div>
);

interface ConditionalPageProps {
  mobile: LazyExoticComponent<ComponentType<any>> | ComponentType<any>;
  desktop: ComponentType<any>;
  [key: string]: any;
}

/**
 * Компонент для условного рендеринга мобильных/десктопных страниц
 */
const ConditionalPage: React.FC<ConditionalPageProps> = ({ mobile: MobileComponent, desktop: DesktopComponent, ...props }) => {
  const isMobile = useIsMobile();
  
  if (isMobile) {
    // Проверяем, является ли компонент lazy (React.lazy создает объект с _payload)
    const isLazyComponent = React.isValidElement(MobileComponent) === false && 
      typeof MobileComponent === 'object' && 
      MobileComponent !== null && 
      typeof (MobileComponent as any) === 'object' &&
      !('render' in MobileComponent) &&
      ('_payload' in MobileComponent || '_result' in MobileComponent || (MobileComponent as any).$$typeof?.toString?.().includes('lazy'));
    
    // Если компонент lazy, используем Suspense, иначе рендерим сразу
    if (isLazyComponent) {
      const LazyComponent = MobileComponent as LazyExoticComponent<ComponentType<any>>;
      return (
        <ErrorBoundary>
          <Suspense fallback={
            <div className="flex items-center justify-center h-full min-h-[400px]">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Загрузка...</p>
              </div>
            </div>
          }>
            <LazyComponent {...props} />
          </Suspense>
        </ErrorBoundary>
      );
    } else {
      // Компонент не lazy, рендерим сразу
      const RegularComponent = MobileComponent as ComponentType<any>;
      return (
        <ErrorBoundary>
          <RegularComponent {...props} />
        </ErrorBoundary>
      );
    }
  }
  
  // Для десктопной версии - проверяем, является ли компонент lazy
  const isDesktopLazy = React.isValidElement(DesktopComponent) === false && 
    typeof DesktopComponent === 'object' && 
    DesktopComponent !== null && 
    typeof (DesktopComponent as any) === 'object' &&
    !('render' in DesktopComponent) &&
    ('_payload' in DesktopComponent || '_result' in DesktopComponent || (DesktopComponent as any).$$typeof?.toString?.().includes('lazy'));
  
  console.log('🖥️ ConditionalPage: Desktop component is lazy?', isDesktopLazy, 'Component:', DesktopComponent);
  
  if (isDesktopLazy) {
    const LazyDesktopComponent = DesktopComponent as LazyExoticComponent<ComponentType<any>>;
    return (
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner />}>
          <LazyDesktopComponent {...props} />
        </Suspense>
      </ErrorBoundary>
    );
  }
  
  // Компонент не lazy - рендерим сразу, это критично для немедленной загрузки данных
  const RegularDesktopComponent = DesktopComponent as ComponentType<any>;
  console.log('✅ ConditionalPage: Рендерим desktop компонент сразу (не lazy)');
  return (
    <ErrorBoundary>
      <RegularDesktopComponent {...props} />
    </ErrorBoundary>
  );
};

export default ConditionalPage;

