import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLayoutState } from '../contexts/LayoutContext';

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
      { id: 'chat', icon: 'fa-comments', label: 'Чат', type: 'right' },
      { id: 'feed', icon: 'fa-stream', label: 'Лента', type: 'right' },
      { id: 'blogs', icon: 'fa-blog', label: 'Блоги', type: 'right' },
    ],
  },
  {
    title: 'Дополнительно',
    items: [
      { id: 'pro', icon: 'fa-crown', label: 'PRO Аккаунт', type: 'page', path: '/pro' },
      { id: 'influence', icon: 'fa-users', label: 'Центр влияния', type: 'page', path: '/influence' },
      { id: 'partners', icon: 'fa-handshake', label: 'Партнёры', type: 'page', path: '/partners' },
    ],
  },
];

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const { leftContent, rightContent, setLeftContent, setRightContent } = useLayoutState();

  const handleItemClick = (item: NavGroup['items'][0]) => {
    if (item.type === 'page' && item.path) {
      navigate(item.path);
      return;
    }

    if (item.type === 'left') {
      if (leftContent === item.id) {
        setLeftContent(null);
      } else {
        setLeftContent(item.id);
      }
    } else if (item.type === 'right') {
      if (rightContent === item.id) {
        setRightContent(null);
      } else {
        setRightContent(item.id);
      }
    }
  };

  const isItemActive = (item: NavGroup['items'][0]) => {
    if (item.type === 'page') {
      return location.pathname === item.path;
    }
    return item.type === 'left' ? leftContent === item.id : rightContent === item.id;
  };

  return (
    <>
      {/* Верхняя панель */}
      <div className="fixed top-0 left-0 right-0 h-[70px] bg-primary text-white flex items-center justify-between px-8 z-50">
        <div className="flex items-center">
          <div className="flex items-center mr-8">
            <i className="fas fa-compass text-2xl"></i>
            <span className="ml-3 font-montserrat font-bold text-lg">
              Horizon Explorer
            </span>
          </div>
          <div className="flex items-center space-x-6">
            <button className="text-white/80 hover:text-white transition-colors">
              <i className="fas fa-bell text-xl"></i>
            </button>
            <button className="text-white/80 hover:text-white transition-colors">
              <i className="fas fa-envelope text-xl"></i>
            </button>
            <div className="relative">
              <input
                type="text"
                placeholder="Поиск..."
                className="bg-white/10 text-white placeholder-white/50 rounded-full px-4 py-2 w-64 focus:outline-none focus:bg-white/20"
              />
              <i className="fas fa-search absolute right-4 top-1/2 -translate-y-1/2 text-white/50"></i>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          <button className="text-white/80 hover:text-white transition-colors">
            <i className="fas fa-cog text-xl"></i>
          </button>
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <i className="fas fa-user text-lg"></i>
            </div>
            <span className="ml-3">Профиль</span>
          </div>
        </div>
      </div>

      {/* Боковая панель */}
      <nav className="sidebar group hover:w-sidebar-expanded">
        <div className="flex items-center px-4 h-[70px] border-b border-white/10">
          <div className="flex items-center overflow-hidden">
            <i className="fas fa-compass text-2xl flex-shrink-0"></i>
            <span className="ml-3 font-montserrat font-bold text-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
              Horizon Explorer
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {navGroups.map((group) => (
            <div key={group.title} className="px-2">
              <div className="px-2 mb-2">
                <span className="text-xs font-semibold text-white/50 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  {group.title}
                </span>
              </div>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`w-full flex items-center px-2 py-2 rounded-lg transition-colors ${
                      isItemActive(item)
                        ? 'bg-white/20 text-white'
                        : 'text-white/80 hover:bg-white/10'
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
    </>
  );
};

export default Sidebar; 