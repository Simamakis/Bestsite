import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLayoutState } from '../contexts/LayoutContext';
import { useAuth } from '../contexts/AuthContext';
import { useGuest } from '../contexts/GuestContext';
import { logFrontend } from '../api/apiClient';
import ProfilePanel from './ProfilePanel';
import AuthGate from './AuthGate';
import { FaBell, FaNewspaper, FaUserPlus, FaSignInAlt } from 'react-icons/fa';
import { usePreload } from '../hooks/usePreload';

interface NavGroup {
  title: string;
  items: {
    id: string;
    icon: string;
    label: string;
    type: 'left' | 'right' | 'page';
    path?: string;
  }[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Навигация',
    items: [
      { id: 'map', icon: 'fa-map-location-dot', label: 'Карта', type: 'left' },
      { id: 'planner', icon: 'fa-route', label: 'Планировщик', type: 'left' },
      { id: 'calendar', icon: 'fa-calendar', label: 'Календарь', type: 'left' },
    ],
  },
  {
    title: 'Общение',
    items: [
      { id: 'feed', icon: 'fa-stream', label: 'Лента', type: 'right' },
      { id: 'posts', icon: 'fa-newspaper', label: 'Посты', type: 'right' },
      // Блоги объединены с постами в единую ленту
      // { id: 'blogs', icon: 'fa-blog', label: 'Блоги', type: 'page', path: '/blog' },
      { id: 'test', icon: 'fa-flask', label: 'Тест', type: 'page', path: '/test' },
    ],
  },

  {
    title: 'Дополнительно',
    items: [
      { id: 'profile', icon: 'fa-user', label: 'Личный кабинет', type: 'right' },
      { id: 'pro', icon: 'fa-crown', label: 'PRO Аккаунт', type: 'page', path: '/pro' },
      { id: 'influence', icon: 'fa-users', label: 'Центр влияния', type: 'page', path: '/centre' },
      { id: 'partners', icon: 'fa-handshake', label: 'Партнёры', type: 'page', path: '/partners' },
    ],
  },
  {
    title: 'Администрирование',
    items: [
      { id: 'admin', icon: 'fa-gauge', label: 'Админ‑панель', type: 'page', path: '/admin' },
      { id: 'user-agreement', icon: 'fa-file-contract', label: 'Пользовательское соглашение', type: 'page', path: '/legal/user-agreement' },
      { id: 'privacy-policy', icon: 'fa-lock', label: 'Политика конфиденциальности', type: 'page', path: '/legal/privacy-policy' },
    ],
  },
];

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const layoutContext = useLayoutState();
  const auth = useAuth();
  const guest = useGuest();
  const [activities, setActivities] = useState<any[]>([]);
  const [postsCount, setPostsCount] = useState<number>(0);
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [authGateType, setAuthGateType] = useState<'marker' | 'route' | 'event' | 'post' | 'blog'>('marker');
  const [clickTimeout, setClickTimeout] = useState<NodeJS.Timeout | null>(null);

  // Загружаем активности при монтировании компонента
  useEffect(() => {
    // Здесь можно добавить реальную загрузку активностей с сервера
    // Пока используем моковые данные
    setActivities([
      { id: 2, type: 'join', isRead: false },
      { id: 3, type: 'system', isRead: false },
    ]);
    // Заглушка: количество новых постов/обсуждений (можно заменить на реальный API)
    setPostsCount(5);
  }, []);

  // Очищаем таймаут при размонтировании
  useEffect(() => {
    return () => {
      if (clickTimeout) {
        clearTimeout(clickTimeout);
      }
    };
  }, [clickTimeout]);

  // НЕ блокируем рендеринг, даже если auth еще не готов
  // useAuth() всегда возвращает объект (даже заглушку), так что эта проверка не нужна
  // if (!auth) {
  //   return (
  //     <div className="sidebar-loading">
  //       <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
  //     </div>
  //   );
  // }

  const { leftContent, rightContent, setLeftContent, setRightContent } = layoutContext;

  // При загрузке на главной странице (/) автоматически активируем кнопку "Посты"
  useEffect(() => {
    if ((location.pathname === '/' || location.pathname === '/posts') && rightContent !== 'posts') {
      console.log('🔄 Sidebar: Автоматически активируем посты для', location.pathname);
      setRightContent('posts');
    }
  }, [location.pathname, rightContent, setRightContent]);

  // Обработка параметра URL profile=1 для открытия профиля
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('profile') === '1') {
      setRightContent('profile');
    }
  }, [location.search, setRightContent]);
  const handleCloseProfile = () => {
    setRightContent(null);
    const params = new URLSearchParams(location.search);
    if (params.get('profile') === '1') {
      params.delete('profile');
      if (process.env.NODE_ENV === 'development') {
      console.log('🔍 Закрываем профиль, текущий путь:', location.pathname);
      }
      // Не делаем navigate, просто удаляем параметр из URL без изменения пути
      const newSearch = params.toString() ? `?${params}` : '';
      window.history.replaceState({}, '', `${location.pathname}${newSearch}`);
      // Профиль закрыт
    }
  };
  const { user } = auth;
  const { preloadRoute } = usePreload();
  const isGuest = !user;
  const guestCounts = guest.getGuestContentCount();

  const handleItemClick = (item: NavGroup['items'][0]) => {
    // Предотвращаем двойные клики
    if (clickTimeout) {
      return;
    }
    
    // Устанавливаем таймаут на 300ms
    const timeout = setTimeout(() => {
      setClickTimeout(null);
    }, 300);
    setClickTimeout(timeout);
    
    logFrontend('SIDEBAR_CLICK', { id: item.id, label: item.label, type: item.type, path: item.path });
    
    if (item.type === 'page' && item.path) {
      // Предзагружаем компонент перед навигацией
      preloadRoute(item.path);
      // Закрываем панели, чтобы не оставались перекрытия/оверлеи
      setLeftContent(null);
      setRightContent(null);
      // Переходим на страницу
      navigate(item.path);
      return;
    }
    
    if (item.type === 'left') {
      // Предзагружаем компонент перед открытием
      const leftRoute = item.id === 'map' ? '/map'
                      : item.id === 'planner' ? '/planner'
                      : item.id === 'calendar' ? '/calendar'
                      : `/${item.id}`;
      preloadRoute(leftRoute);
      
      // Если уже активен - закрываем
      if (leftContent === item.id) {
        setLeftContent(null);
        return;
      }
      // Иначе открываем
      setLeftContent(item.id);
      // Если мы на страницах, которые всегда одиночные ('/' или '/posts'),
      // переключаем URL на соответствующий маршрут левой панели,
      // чтобы макет вышел из одиночного режима и показал левую панель
      if (location.pathname === '/' || location.pathname === '/posts') {
        navigate(leftRoute);
      }
      return;
    }
    
    if (item.type === 'right') {
      // Предзагружаем компоненты для правых панелей
      if (item.id === 'posts') {
        preloadRoute('/posts');
      }
      // Профиль не нужно предзагружать - он уже статически импортируется
      
      // Если уже активен - закрываем
      if (rightContent === item.id) {
        setRightContent(null);
        return;
      }
      // Иначе открываем
      setRightContent(item.id);
      
      // Специальная обработка для постов
      if (item.id === 'posts') {
        navigate('/posts');
        return;
      }
      
      // Специальная обработка для профиля
      if (item.id === 'profile') {
        // Уже обрабатывается setRightContent
        return;
      }
      
      // Открываем остальные
      return;
    }
  };

  const isItemActive = (item: NavGroup['items'][0]) => {
    if (item.type === 'page') {
      // Для страниц типа page активны только если мы на этой странице
      return location.pathname === item.path;
    }
    if (item.type === 'left') {
      // Активен ТОЛЬКО при точном совпадении пути либо если явно открыта соответствующая панель
      const isExactRoute =
        (item.id === 'planner' && location.pathname === '/planner') ||
        (item.id === 'map' && location.pathname === '/map') ||
        (item.id === 'calendar' && location.pathname === '/calendar');
      const isPanelOpen = leftContent === item.id;
      return isExactRoute || isPanelOpen;
    }
    if (item.type === 'right') {
      // Для posts - активен если панель открыта ИЛИ мы на главной странице или /posts
      if (item.id === 'posts') {
        return rightContent === item.id || location.pathname === '/' || location.pathname === '/posts';
      }
      // Для остальных (chat/feed) - активен если панель открыта
      return rightContent === item.id;
    }
    return false;
  };

  return (
    <>
      {/* Верхняя панель */}
      <div className="fixed top-0 left-0 right-0 h-[70px] text-gray-800 flex items-center justify-between px-8 z-50" style={{ background: '#ffffff' }}>
        <div className="flex items-center">
          <div className="flex items-center mr-8">
            <i className="fas fa-compass text-2xl text-blue-600"></i>
            <span className="ml-3 font-montserrat font-bold text-lg">
              ГеоБлог.рф
            </span>
          </div>
          <div className="flex items-center space-x-6">
            <div className="relative">
              <input
                type="text"
                placeholder="Поиск..."
                className="bg-gray-100 text-gray-800 placeholder-gray-500 rounded-full px-4 py-2 w-64 focus:outline-none focus:bg-gray-200 border border-gray-200"
              />
              <i className="fas fa-search absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"></i>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          {/* Уведомления */}
          <button 
            className="text-gray-600 hover:text-gray-800 transition-colors relative"
            onClick={() => {
              navigate('/activity');
            }}
            title="Лента активности"
          >
            <FaBell className="text-xl" />
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
              {activities?.length > 0 ? activities.length : 0}
            </span>
          </button>
          

          {/* Посты / обсуждения */}
          <button 
            className="text-gray-600 hover:text-gray-800 transition-colors relative"
            onClick={() => {
              navigate('/posts?posts=1');
            }}
            title="Посты и обсуждения"
          >
            <FaNewspaper className="text-xl" />
            <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full min-w-4 h-4 px-[2px] flex items-center justify-center">
              {postsCount > 99 ? '99+' : postsCount}
            </span>
          </button>
          {isGuest ? (
            <div className="flex items-center space-x-2">
              {/* Кнопка входа */}
              <button
                onClick={() => {
                  setAuthGateType('marker');
                  setShowAuthGate(true);
                }}
                className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                title="Войти в систему"
              >
                <FaSignInAlt className="w-4 h-4 mr-2" />
                <span className="text-sm font-medium">Войти</span>
              </button>
              
              {/* Кнопка регистрации */}
              <button
                onClick={() => {
                  setAuthGateType('marker');
                  setShowAuthGate(true);
                }}
                className="flex items-center px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
                title="Зарегистрироваться"
              >
                <FaUserPlus className="w-4 h-4 mr-2" />
                <span className="text-sm font-medium">Регистрация</span>
              </button>
              
              {/* Индикатор гостевого контента */}
              {guest.hasGuestContent() && (
                <div className="flex items-center space-x-1 text-xs text-gray-500">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Гость</span>
                </div>
              )}
            </div>
          ) : (
            <button
              data-profile-button
              className="flex items-center text-gray-600 hover:text-gray-800 transition-colors"
              onClick={() => {
                // Маршрутный триггер, чтобы работало сразу после перезагрузки
                navigate('/?profile=1');
              }}
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                {user?.avatar_url ? (
                  <img 
                    src={user.avatar_url} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <i className="fas fa-user text-lg"></i>
                )}
              </div>
              <span className="ml-3 font-medium">
                {user.username}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Боковая панель */}
      <nav className="sidebar group hover:w-sidebar-expanded">
        <div className="flex items-center px-4 h-[70px] border-b border-gray-200">
          <div className="flex items-center overflow-hidden">
            <i className="fas fa-compass text-2xl flex-shrink-0 text-blue-600"></i>
            <span className="ml-3 font-montserrat font-bold text-lg text-gray-800 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
              ГеоБлог.рф
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {navGroups.map((group) => (
            <div key={group.title} className="px-2">
              <div className="px-2 mb-2">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  {group.title}
                </span>
              </div>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    onMouseEnter={() => {
                      // Предзагружаем компонент при наведении
                      if (item.type === 'page' && item.path) {
                        preloadRoute(item.path);
                      }
                    }}
                    className={`w-full flex items-center px-2 py-2 rounded-lg transition-colors ${
                      isItemActive(item)
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <i className={`fas ${item.icon} w-6 text-center`}></i>
                    <span className="ml-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}

        </div>
      </nav>

      {/* Profile Panel - модальное окно поверх всего */}
      {rightContent === 'profile' && (
        <ProfilePanel onClose={handleCloseProfile} />
      )}

      {/* AuthGate - модальное окно для регистрации гостей */}
      <AuthGate
        isOpen={showAuthGate}
        onClose={() => setShowAuthGate(false)}
        contentType={authGateType}
      />
    </>
  );
};

export default Sidebar;