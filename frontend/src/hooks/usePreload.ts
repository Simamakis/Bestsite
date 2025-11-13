import { useCallback } from 'react';

export const usePreload = () => {
  const preloadRoute = useCallback((route: string) => {
    // Preload route components
    switch (route) {
      case '/map':
        import('../pages/Map');
        break;
      case '/planner':
        import('../pages/Planner');
        break;
      // Блоги объединены с постами в единую ленту
      // case '/blog':
      //   import('../pages/Blog');
      //   break;
      case '/calendar':
        import('../pages/Calendar');
        break;
      case '/chat':
// Чаты отключены фичефлагом
        break;
      case '/activity':
        import('../pages/Activity');
        break;
      case '/friends':
        import('../pages/Friends');
        break;
      // Профиль как отдельная страница удалён
      case '/admin/moderation':
        import('../pages/ModerationPage');
        break;
      case '/legal/user-agreement':
        import('../pages/UserAgreement');
        break;
      case '/legal/privacy-policy':
        import('../pages/PrivacyPolicy');
        break;
      case '/centre':
        import('../pages/CentrePage');
        break;
      // Posts теперь загружается статически (не лениво), предзагрузка не нужна
      // case '/posts':
      //   import('../pages/Posts');
      //   break;
      // Профиль не нужно предзагружать - он уже статически импортируется в Sidebar.tsx
      // case '/profile':
      //   import('../components/ProfilePanel');
      //   break;
    }
  }, []);

  const preloadOnIdle = useCallback(() => {
    // Preload critical components when idle
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => {
        preloadRoute('/map');
        // preloadRoute('/blog');
        preloadRoute('/planner');
      });
    } else {
      setTimeout(() => {
        preloadRoute('/map');
        // preloadRoute('/blog');
        preloadRoute('/planner');
      }, 100);
    }
  }, [preloadRoute]);

  return {
    preloadRoute,
    preloadOnIdle
  };
};
