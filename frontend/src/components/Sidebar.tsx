import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLayoutState } from '../contexts/LayoutContext';
import { useContentStore, ContentType } from '../stores/contentStore';
import { useAuth } from '../contexts/AuthContext';
import { useGuest } from '../contexts/GuestContext';
import { logFrontend } from '../api/apiClient';
import ProfilePanel from './ProfilePanel';
import AuthGate from './AuthGate';
import { FaBell, FaNewspaper, FaUserPlus, FaSignInAlt } from 'react-icons/fa';
import { usePreload } from '../hooks/usePreload';
import NotificationIcon from './Notifications/NotificationIcon';

interface NavGroup {
  title: string;
  items: {
    id: string;
    icon: string;
    label: string;
    type: 'left' | 'right' | 'page';
    path?: string;
    adminOnly?: boolean;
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
      // Админ панель показывается только админам (проверка в рендере)
      { id: 'admin', icon: 'fa-gauge', label: 'Админ‑панель', type: 'page', path: '/admin', adminOnly: true },
      { id: 'user-agreement', icon: 'fa-file-contract', label: 'Пользовательское соглашение', type: 'page', path: '/legal/user-agreement' },
      { id: 'privacy-policy', icon: 'fa-lock', label: 'Политика конфиденциальности', type: 'page', path: '/legal/privacy-policy' },
    ],
  },
];

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const layoutContext = useLayoutState();
  // Используем store для управления панелями
  // КРИТИЧНО: Читаем только значения, функции вызываем напрямую из store
  const leftContent = useContentStore((state) => state.leftContent);
  const rightContent = useContentStore((state) => state.rightContent);
  
  const auth = useAuth();
  const guest = useGuest();
  const [activities, setActivities] = useState<any[]>([]);
  const [postsCount, setPostsCount] = useState<number>(0);
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [authGateType, setAuthGateType] = useState<'marker' | 'route' | 'event' | 'post' | 'blog'>('marker');
  const [showUserMenu, setShowUserMenu] = useState(false);
  // Удаляем старую защиту через clickTimeout - используем useRef вместо этого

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

  // Очистка при размонтировании не требуется - useRef автоматически очищается

  // НЕ блокируем рендеринг, даже если auth еще не готов
  // useAuth() всегда возвращает объект (даже заглушку), так что эта проверка не нужна
  // if (!auth) {
  //   return (
  //     <div className="sidebar-loading">
  //       <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
  //     </div>
  //   );
  // }

  // КРИТИЧНО: НЕ принудительно открываем посты
  // LayoutContext уже имеет посты по умолчанию
  // Открываем посты только если пользователь явно на них нажал

  // Обработка параметра URL profile=1 для открытия профиля
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('profile') === '1') {
      // Вызываем напрямую из store, чтобы избежать проблем с замыканиями
      useContentStore.getState().openRightPanel('profile' as ContentType);
    }
  }, [location.search]);
  const handleCloseProfile = () => {
    // При закрытии профиля возвращаемся к постам
    // Вызываем напрямую из store
    useContentStore.getState().openRightPanel('posts');
    const params = new URLSearchParams(location.search);
    if (params.get('profile') === '1') {
      params.delete('profile');
      if (process.env.NODE_ENV === 'development') {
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

  // КРИТИЧНО: Используем useRef для отслеживания последнего клика
  const lastClickRef = React.useRef<{ itemId: string; timestamp: number } | null>(null);
  const isProcessingRef = React.useRef(false);

  const handleItemClick = (item: NavGroup['items'][0], event?: React.MouseEvent) => {
    // Предотвращаем всплытие события
    event?.stopPropagation();
    event?.preventDefault();
    
    const now = Date.now();
    const lastClick = lastClickRef.current;
    
    // КРИТИЧНО: Защита от двойных кликов - проверяем и по таймауту, и по ID элемента
    if (isProcessingRef.current) {
      return;
    }
    
    // Если тот же элемент был кликнут менее 500ms назад - игнорируем
    if (lastClick && lastClick.itemId === item.id && (now - lastClick.timestamp) < 500) {
      return;
    }
    
    // Устанавливаем флаг обработки
    isProcessingRef.current = true;
    lastClickRef.current = { itemId: item.id, timestamp: now };
    
    // Сбрасываем флаг через 500ms
    setTimeout(() => {
      isProcessingRef.current = false;
    }, 500);
    
    logFrontend('SIDEBAR_CLICK', { id: item.id, label: item.label, type: item.type, path: item.path });
    
    // КРИТИЧНО: Вызываем функции напрямую из store, чтобы избежать проблем с замыканиями
    const store = useContentStore.getState();
    
    if (item.type === 'page' && item.path) {
      // Предзагружаем компонент перед навигацией
      preloadRoute(item.path);
      // КРИТИЧНО: Страницы типа 'page' сбрасывают панели двухоконного режима
      store.resetAllPanels();
      // Переходим на страницу
      navigate(item.path);
      return;
    }
    
    if (item.type === 'left') {
      // Предзагружаем компонент ПЕРЕД открытием панели
      const leftRoute = item.id === 'map' ? '/map'
                      : item.id === 'planner' ? '/planner'
                      : item.id === 'calendar' ? '/calendar'
                      : `/${item.id}`;
      
      // КРИТИЧНО: Предзагружаем компонент СИНХРОННО перед открытием
      // Это гарантирует, что компонент начнет загружаться сразу
      preloadRoute(leftRoute);
      
      // Для календаря: открываем как leftContent (может работать с постами/лентой справа)
      if (item.id === 'calendar') {
        // Если календарь уже открыт справа - перемещаем его влево
        if (store.rightContent === 'calendar') {
          store.setRightContent(null);
        }
        store.setLeftContent('calendar');
        // Если нет правого контента - открываем посты по умолчанию
        if (!store.rightContent) {
          store.setRightContent('posts');
        }
      } else {
        // Для остальных левых компонентов - стандартная логика
        store.toggleLeftPanel(item.id as ContentType);
      }
      
      // Переключаем маршрут (если нужно)
      if (location.pathname !== leftRoute) {
        navigate(leftRoute);
      }
      return;
    }
    
    if (item.type === 'right') {
      // Предзагружаем компоненты для правых панелей
      if (item.id === 'posts') {
        preloadRoute('/posts');
      }
      
      // КРИТИЧНО: Вызываем напрямую из store для синхронного обновления
      // Если календарь уже в leftContent - он остается там, правый контент просто меняется
      store.toggleRightPanel(item.id as ContentType);
      
      // Специальная обработка для постов - переключаем маршрут если нужно
      if (item.id === 'posts' && location.pathname !== '/' && location.pathname !== '/posts') {
        navigate('/posts');
      }
      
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
      const isPanelOpen = leftContent === item.id || (item.id === 'calendar' && (leftContent === 'calendar' || rightContent === 'calendar'));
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
          {/* Уведомления о модерации */}
          {user && <NotificationIcon />}
          
          {/* Лента активности */}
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
            <div className="relative">
              <button
                data-profile-button
                className="flex items-center text-gray-600 hover:text-gray-800 transition-colors"
                onClick={() => {
                  setShowUserMenu(!showUserMenu);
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
                <i className={`fas fa-chevron-down ml-2 text-xs transition-transform ${showUserMenu ? 'rotate-180' : ''}`}></i>
              </button>

              {/* Выпадающее меню пользователя */}
              {showUserMenu && (
                <>
                  {/* Overlay для закрытия меню при клике вне его */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowUserMenu(false)}
                  ></div>
                  
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                    {/* Информация о пользователе */}
                    <div className="p-4 border-b border-gray-200">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                          {user?.avatar_url ? (
                            <img 
                              src={user.avatar_url} 
                              alt="Profile" 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <i className="fas fa-user text-xl"></i>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {user?.username}
                          </p>
                          {user?.email && (
                            <p className="text-sm text-gray-500 truncate">
                              {user.email}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Меню действий */}
                    <div className="py-2">
                      <button
                        onClick={() => {
                          navigate('/?profile=1');
                          setShowUserMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-100 transition-colors flex items-center"
                      >
                        <i className="fas fa-user-circle w-5 mr-3 text-gray-400"></i>
                        Личный кабинет
                      </button>
                      
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          setAuthGateType('marker');
                          setShowAuthGate(true);
                        }}
                        className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-100 transition-colors flex items-center"
                      >
                        <i className="fas fa-exchange-alt w-5 mr-3 text-gray-400"></i>
                        Сменить аккаунт
                      </button>
                      
                      <div className="border-t border-gray-200 my-1"></div>
                      
                      <button
                        onClick={() => {
                          auth.logout();
                          setShowUserMenu(false);
                          // Перезагружаем страницу для полной очистки состояния
                          window.location.href = '/';
                        }}
                        className="w-full px-4 py-2 text-left text-red-600 hover:bg-red-50 transition-colors flex items-center"
                      >
                        <i className="fas fa-sign-out-alt w-5 mr-3"></i>
                        Выйти
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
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
                {group.items
                  .filter((item) => {
                    // Скрываем админ-элементы от не-админов
                    if (item.adminOnly && (!auth?.user || auth.user.role !== 'admin')) {
                      return false;
                    }
                    return true;
                  })
                  .map((item) => {
                  const isCalendarActive = item.id === 'calendar' && (
                    leftContent === 'calendar' || 
                    rightContent === 'calendar' || 
                    location.pathname === '/calendar'
                  );
                  
                  return (
                    <React.Fragment key={item.id}>
                      <button
                        onClick={(e) => handleItemClick(item, e)}
                        onMouseEnter={() => {
                          // КРИТИЧНО: Предзагружаем компонент при наведении для всех типов
                          if (item.type === 'page' && item.path) {
                            preloadRoute(item.path);
                          } else if (item.type === 'left') {
                            // Предзагружаем левые панели при наведении
                            const leftRoute = item.id === 'map' ? '/map'
                                            : item.id === 'planner' ? '/planner'
                                            : `/${item.id}`;
                            preloadRoute(leftRoute);
                          } else if (item.type === 'right') {
                            // Предзагружаем правые панели при наведении
                            if (item.id === 'posts') {
                              // Posts уже загружен статически, не нужно предзагружать
                            } else if (item.id === 'feed') {
                              preloadRoute('/activity');
                            } else if (item.id === 'chat') {
                              preloadRoute('/chat');
                            } else if (item.id === 'friends') {
                              preloadRoute('/friends');
                            } else if (item.id === 'calendar') {
                              preloadRoute('/calendar');
                            }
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
                      
                      {/* Подкнопки для календаря */}
                      {isCalendarActive && (
                        <div className="ml-4 space-y-1 mt-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const store = useContentStore.getState();
                              // Если карта уже открыта вместе с календарем - закрываем карту, календарь остается
                              if (leftContent === 'map' && rightContent === 'calendar') {
                                store.closeLeftPanel();
                                // Календарь переходит в leftContent
                                store.setLeftContent('calendar');
                              } else {
                                // Открываем карту слева, календарь справа
                                preloadRoute('/map');
                                store.openLeftPanel('map');
                                store.setRightContent('calendar');
                                if (location.pathname !== '/map') {
                                  navigate('/map');
                                }
                              }
                            }}
                            className={`w-full flex items-center px-2 py-1.5 rounded-lg transition-colors text-sm ${
                              leftContent === 'map' && rightContent === 'calendar'
                                ? 'bg-blue-100 text-blue-700'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            <span className="ml-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                              + карта
                            </span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const store = useContentStore.getState();
                              // Если планировщик уже открыт вместе с календарем - закрываем планировщик, календарь остается как leftContent
                              if (leftContent === 'planner' && rightContent === 'calendar') {
                                store.closeLeftPanel();
                                // Календарь переходит в leftContent
                                store.setLeftContent('calendar');
                              } else {
                                // Открываем планировщик слева, календарь справа
                                preloadRoute('/planner');
                                store.openLeftPanel('planner');
                                // Убеждаемся, что календарь в rightContent
                                if (leftContent === 'calendar') {
                                  store.setLeftContent(null);
                                }
                                store.setRightContent('calendar');
                                if (location.pathname !== '/planner') {
                                  navigate('/planner');
                                }
                              }
                            }}
                            className={`w-full flex items-center px-2 py-1.5 rounded-lg transition-colors text-sm ${
                              leftContent === 'planner' && rightContent === 'calendar'
                                ? 'bg-blue-100 text-blue-700'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            <span className="ml-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                              + планировщик
                            </span>
                          </button>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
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