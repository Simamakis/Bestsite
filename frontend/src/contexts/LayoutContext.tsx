import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

type ContentId = string | null;

interface ChatWindow {
  id: string;
  userId: string;
  username: string;
}

// Интерфейс для данных маршрута, передаваемых в блог
interface RouteDataForBlog {
  title: string;
  points: Array<{
    id: string;
    title: string;
    latitude: number;
    longitude: number;
    description?: string;
  }>;
  totalDistance?: number;
  estimatedDuration?: number;
  polyline?: [number, number][];
}

// Интерфейс для данных метки, передаваемых в блог
interface MarkerDataForBlog {
  id: string;
  title: string;
  description?: string;
  latitude: number;
  longitude: number;
  category?: string;
  address?: string;
  hashtags?: string[];
  photoUrls?: string[];
}

interface LayoutContextType {
  leftContent: ContentId;
  rightContent: ContentId;
  chatWindows: ChatWindow[];
  routeDataForBlog: RouteDataForBlog | null;
  markerDataForBlog: MarkerDataForBlog | null;
  selectedRouteId: number | null;
  currentRouteId: number | null;
  currentMarkerId: number | null;
  currentEventId: number | null;
  setLeftContent: (id: ContentId) => void;
  setRightContent: (id: ContentId) => void;
  addChatWindow: (userId: string, username: string) => void;
  removeChatWindow: (id: string) => void;
  setRouteDataForBlog: (data: RouteDataForBlog | null) => void;
  setMarkerDataForBlog: (data: MarkerDataForBlog | null) => void;
  resetAllPanels: () => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export const LayoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Загружаем состояние из localStorage при инициализации
  // При загрузке приложения на главной странице автоматически активируем посты
  const [leftContent, setLeftContent] = useState<ContentId>(null);
  const [rightContent, setRightContent] = useState<ContentId>(() => {
    // Если мы на главной странице, автоматически активируем посты
    if (typeof window !== 'undefined' && (window.location.pathname === '/' || window.location.pathname === '/posts')) {
      return 'posts';
    }
    return null;
  });
  
  const [chatWindows, setChatWindows] = useState<ChatWindow[]>([]);
  const [routeDataForBlog, setRouteDataForBlog] = useState<RouteDataForBlog | null>(null);
  const [markerDataForBlog, setMarkerDataForBlog] = useState<MarkerDataForBlog | null>(null);
  
  // Новые состояния для постов
  const [selectedRouteId, setSelectedRouteId] = useState<number | null>(null);
  const [currentRouteId, setCurrentRouteId] = useState<number | null>(null);
  const [currentMarkerId, setCurrentMarkerId] = useState<number | null>(null);
  const [currentEventId, setCurrentEventId] = useState<number | null>(null);

  // Мемоизированные функции для предотвращения лишних перерендеров
  const memoizedSetLeftContent = useCallback((id: ContentId) => {
    setLeftContent(id);
  }, []);

  const memoizedSetRightContent = useCallback((id: ContentId) => {
    console.log('🚀 setRightContent called:', id);
    setRightContent(id);
  }, []);

  // Панели не сохраняются в localStorage - они управляются только через Sidebar

  const addChatWindow = (userId: string, username: string) => {
    const newChat: ChatWindow = {
      id: `chat-${Date.now()}`,
      userId,
      username
    };
    setChatWindows(prev => [...prev, newChat]);
  };

  const removeChatWindow = (id: string) => {
    setChatWindows(prev => prev.filter(chat => chat.id !== id));
  };

  const resetAllPanels = () => {
    setLeftContent(null);
    setRightContent(null);
  };

  const contextValue = useMemo(() => ({
    leftContent,
    rightContent,
    chatWindows,
    routeDataForBlog,
    markerDataForBlog,
    selectedRouteId,
    currentRouteId,
    currentMarkerId,
    currentEventId,
    setLeftContent: memoizedSetLeftContent,
    setRightContent: memoizedSetRightContent,
    addChatWindow,
    removeChatWindow,
    setRouteDataForBlog,
    setMarkerDataForBlog,
    resetAllPanels,
  }), [
    leftContent,
    rightContent,
    chatWindows,
    routeDataForBlog,
    markerDataForBlog,
    selectedRouteId,
    currentRouteId,
    currentMarkerId,
    currentEventId,
    memoizedSetLeftContent,
    memoizedSetRightContent,
    addChatWindow,
    removeChatWindow,
    setRouteDataForBlog,
    setMarkerDataForBlog,
    resetAllPanels,
  ]);

  return (
    <LayoutContext.Provider value={contextValue}>
      {children}
    </LayoutContext.Provider>
  );
};

export const useLayoutState = () => {
  const context = useContext(LayoutContext);
  if (!context) {
    // Возвращаем заглушку вместо undefined для предотвращения блокировки рендеринга
    return {
      leftContent: null,
      rightContent: null,
      chatWindows: [],
      routeDataForBlog: null,
      markerDataForBlog: null,
      selectedRouteId: null,
      currentRouteId: null,
      currentMarkerId: null,
      currentEventId: null,
      setLeftContent: (id: ContentId) => { 
        console.warn('⚠️ LayoutContext не инициализирован - setLeftContent:', id);
      },
      setRightContent: (id: ContentId) => { 
        console.warn('⚠️ LayoutContext не инициализирован - setRightContent:', id);
      },
      addChatWindow: () => {},
      removeChatWindow: () => {},
      setRouteDataForBlog: () => {},
      setMarkerDataForBlog: () => {},
      resetAllPanels: () => {},
    };
  }
  return context;
}; 