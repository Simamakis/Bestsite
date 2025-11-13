import React, { createContext, useContext, useState, useEffect } from 'react';

// Типы для избранного
export interface FavoriteRoute {
  id: string;
  title: string;
  distance: number;
  duration: number;
  rating: number;
  addedAt: Date;
  likes: number;
  isOriginal: boolean; // Родительский маршрут или форк
  parentRouteId?: string; // Для форков
  points?: any[]; // Точки маршрута
  waypoints?: Array<{
    id: string;
    latitude: number;
    longitude: number;
    name?: string;
    description?: string;
    order: number;
  }>;
  created_at: string;
  updated_at: string;
  
  // НОВОЕ: Категории вместо purpose
  categories: {
    personal: boolean;  // Всегда true (избранное)
    post: boolean;     // [ ] Посты
    blog: boolean;     // [ ] Блоги
    event: boolean;    // [ ] События
  };
  
  // СТАРОЕ: оставляем для совместимости, но помечаем как deprecated
  /** @deprecated Используйте categories вместо purpose */
  purpose?: 'personal' | 'blog' | 'post' | 'event' | 'shared' | 'draft';
  category?: string; // Оставляем для совместимости
  
  tags: string[]; // Теги для поиска и фильтрации
  description?: string; // Описание маршрута
  visibility: 'private' | 'public' | 'friends'; // Видимость маршрута
  isTemplate?: boolean; // Шаблон для копирования
  lastUsed?: Date; // Последнее использование
  usageCount: number; // Количество использований
  relatedContent?: {
    blogs?: string[]; // ID связанных блогов
    events?: string[]; // ID связанных событий
    posts?: string[]; // ID связанных постов
  };
}

export interface FavoritePlace {
  id: string;
  name: string;
  location: string;
  type: string; // Достопримечательность, ресторан, отель и т.д.
  rating: number;
  addedAt: Date;
  coordinates: [number, number];
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
  
  // НОВОЕ: Категории вместо purpose
  categories: {
    personal: boolean;  // Всегда true (избранное)
    post: boolean;     // [ ] Посты
    blog: boolean;     // [ ] Блоги
    event: boolean;    // [ ] События
  };
  
  // СТАРОЕ: оставляем для совместимости, но помечаем как deprecated
  /** @deprecated Используйте categories вместо purpose */
  purpose?: 'personal' | 'blog' | 'post' | 'event' | 'draft';
  
  tags: string[]; // Теги для поиска и фильтрации
  description?: string; // Описание места
  visibility: 'private' | 'public' | 'friends'; // Видимость места
  lastUsed?: Date; // Последнее использование
  usageCount: number; // Количество использований
  relatedContent?: {
    blogs?: string[]; // ID связанных блогов
    events?: string[]; // ID связанных событий
    posts?: string[]; // ID связанных постов
  };
}

export interface FavoriteEvent {
  id: string;
  title: string;
  description?: string;
  date: string;
  time?: string;
  location: string;
  latitude: number;
  longitude: number;
  participants?: string;
  addedAt: Date;
  category: string; // Праздник, фестиваль, выставка и т.д.
  created_at: string;
  updated_at: string;
  
  // Новые поля для категоризации
  purpose: 'personal' | 'blog' | 'post' | 'event' | 'draft';
  tags: string[]; // Теги для поиска и фильтрации
  visibility: 'private' | 'public' | 'friends'; // Видимость события
  lastUsed?: Date; // Последнее использование
  usageCount: number; // Количество использований
  relatedContent?: {
    blogs?: string[]; // ID связанных блогов
    events?: string[]; // ID связанных событий
    posts?: string[]; // ID связанных постов
  };
}

export interface FavoriteBlog {
  id: string;
  title: string;
  publishedAt: Date;
  views: number;
  likes: number;
  comments: number;
  rating: number;
  tags: string[];
  relatedRoutes?: string[]; // ID связанных маршрутов
  relatedPlaces?: string[]; // ID связанных мест
}

interface FavoritesContextType {
  // Маршруты
  favoriteRoutes: FavoriteRoute[];
  addFavoriteRoute: (route: Omit<FavoriteRoute, 'addedAt'>) => void;
  removeFavoriteRoute: (id: string) => void;
  updateFavoriteRoute: (id: string, updates: Partial<FavoriteRoute>) => void;
  isRouteFavorite: (id: string) => boolean;
  clearAllRoutes: () => void;
  
  // Места
  favoritePlaces: FavoritePlace[];
  addFavoritePlace: (place: Omit<FavoritePlace, 'addedAt'>) => void;
  addToFavorites: (marker: any, category?: string) => void;
  removeFavoritePlace: (id: string) => void;
  updateFavoritePlace: (id: string, updates: Partial<FavoritePlace>) => void;
  isPlaceFavorite: (id: string) => boolean;
  
  // События
  favoriteEvents: FavoriteEvent[];
  addFavoriteEvent: (event: Omit<FavoriteEvent, 'addedAt'>) => void;
  removeFavoriteEvent: (id: string) => void;
  isEventFavorite: (id: string) => boolean;
  
  // Блоги
  favoriteBlogs: FavoriteBlog[];
  addFavoriteBlog: (blog: Omit<FavoriteBlog, 'publishedAt'>) => void;
  removeFavoriteBlog: (id: string) => void;
  isBlogFavorite: (id: string) => boolean;
  
  // Статистика
  getFavoritesStats: () => {
    totalRoutes: number;
    totalPlaces: number;
    totalEvents: number;
    totalBlogs: number;
    totalItems: number;
  };

  // Совместимый API для Map.tsx и FavoritesPanel
  favorites: any[];
  setFavorites: React.Dispatch<React.SetStateAction<any[]>>;
  clearDuplicates: () => void;

  // Глобально выбранные ID меток в избранном (чекбоксы)
  selectedMarkerIds: string[];
  setSelectedMarkerIds: React.Dispatch<React.SetStateAction<string[]>>;

  // Открытость панели избранного (единое состояние для map/planner)
  favoritesOpen: boolean;
  setFavoritesOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Загружаем избранные маршруты из localStorage (без демо-данных)
  const [favoriteRoutes, setFavoriteRoutes] = useState<FavoriteRoute[]>(() => {
    const saved = localStorage.getItem('favorites-routes');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((route: any) => ({
        ...route,
        addedAt: route.addedAt ? new Date(route.addedAt) : new Date(),
        categories: route.categories || {
          personal: true,
          post: route.purpose === 'post',
          blog: route.purpose === 'blog',
          event: route.purpose === 'event'
        }
      }));
    }
    return [];
  });
  
  const [favoritePlaces, setFavoritePlaces] = useState<FavoritePlace[]>(() => {
    // Загружаем из localStorage для всех пользователей (до интеграции API)
    const saved = localStorage.getItem('favorites-places');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Преобразуем строки дат обратно в объекты Date
      return parsed.map((place: any) => ({
        ...place,
        coordinates: place.coordinates || [],
        addedAt: place.addedAt ? new Date(place.addedAt) : new Date()
      }));
    }
    return [];
  });

  // Миграция: удаляем старый демо-маршрут из предыдущих сборок, если он остался в localStorage
  useEffect(() => {
    if (favoriteRoutes.some(r => r.id === 'moscow-center-route')) {
      setFavoriteRoutes(prev => prev.filter(r => r.id !== 'moscow-center-route'));
    }
  }, []);

  // Сохраняем избранные места в localStorage (временно для всех пользователей, пока нет API)
  useEffect(() => {
    localStorage.setItem('favorites-places', JSON.stringify(favoritePlaces));
  }, [favoritePlaces]);
  
  const [favoriteEvents, setFavoriteEvents] = useState<FavoriteEvent[]>(() => {
    const saved = localStorage.getItem('favorites-events');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Преобразуем строки дат обратно в объекты Date
      return parsed.map((event: any) => ({
        ...event,
        date: event.date ? new Date(event.date) : new Date(),
        addedAt: event.addedAt ? new Date(event.addedAt) : new Date()
      }));
    }
    
    // Тестовые данные для демонстрации
    return [
      {
        id: "gorky-park-concert",
        title: "Концерт в парке Горького",
        description: "Летний концерт под открытым небом с участием местных и приглашенных артистов",
        date: "2025-07-15T19:00:00",
        time: "19:00",
        location: "Парк Горького, Москва",
        latitude: 55.7320,
        longitude: 37.6014,
        participants: "500+",
        addedAt: new Date(),
        category: "concert",
        purpose: "post",
        tags: ["концерт", "парк", "лето"],
        visibility: "public",
        usageCount: 0,
        relatedContent: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];
  });
  
  const [favoriteBlogs, setFavoriteBlogs] = useState<FavoriteBlog[]>(() => {
    const saved = localStorage.getItem('favorites-blogs');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Преобразуем строки дат обратно в объекты Date
      return parsed.map((blog: any) => ({
        ...blog,
        publishedAt: blog.publishedAt ? new Date(blog.publishedAt) : new Date()
      }));
    }
    return [];
  });

  // Глобальное состояние выбранных чекбоксов избранных меток (не сохраняем между сессиями)
  const [selectedMarkerIds, _setSelectedMarkerIds] = useState<string[]>([]);

  const setSelectedMarkerIds: React.Dispatch<React.SetStateAction<string[]>> = (next) => {
    _setSelectedMarkerIds(prev => {
      const resolved = typeof next === 'function' ? (next as (p: string[]) => string[])(prev) : next;
      const safeArray = Array.isArray(resolved) ? resolved : [];
      return Array.from(new Set(safeArray));
    });
  };

  // На всякий случай очищаем старые сохранённые ID из предыдущих версий
  useEffect(() => {
    try { localStorage.removeItem('favorites-selected-ids'); } catch {}
  }, []);

  // Глобальное состояние открытости панели избранного
  const [favoritesOpen, _setFavoritesOpen] = useState<boolean>(false);

  const setFavoritesOpen: React.Dispatch<React.SetStateAction<boolean>> = (next) => {
    _setFavoritesOpen(prev => (typeof next === 'function' ? (next as (p: boolean) => boolean)(prev) : next));
  };

  useEffect(() => {
    try {
      if (favoritesOpen) localStorage.setItem('ui-favorites-open', '1');
      else localStorage.removeItem('ui-favorites-open');
    } catch {}
  }, [favoritesOpen]);


  // Совместимый API для Map.tsx и FavoritesPanel
  const setFavorites = useState<any[]>(() => 
    favoritePlaces.map(place => ({
      id: place.id,
      title: place.name,
      latitude: place.coordinates[0],
      longitude: place.coordinates[1],
      category: place.type,
      address: place.location
    }))
  )[1];

  // Обновляем favorites при изменении favoritePlaces
  useEffect(() => {
    setFavorites(
      favoritePlaces.map(place => ({
        id: place.id,
        title: place.name,
        latitude: place.coordinates[0],
        longitude: place.coordinates[1],
        category: place.type,
        address: place.location
      }))
    );
  }, [favoritePlaces]);

  // Сохраняем в localStorage при изменении
  useEffect(() => {
    localStorage.setItem('favorites-routes', JSON.stringify(favoriteRoutes));
  }, [favoriteRoutes]);

  // Делаем функцию исправления координат доступной глобально
  useEffect(() => {
    (window as any).fixVladimirCoordinates = () => {
      setFavoritePlaces(prev => prev.map(place => {
        if (place.name === "Ледовый комплекс \"Владимир\"" || place.name.includes("Владимир")) {
          return {
            ...place,
            coordinates: [56.1286, 40.4066], // Правильные координаты Владимира
            latitude: 56.1286,
            longitude: 40.4066
          };
        }
        return place;
      }));
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('favorites-places', JSON.stringify(favoritePlaces));
  }, [favoritePlaces]);

  useEffect(() => {
    localStorage.setItem('favorites-events', JSON.stringify(favoriteEvents));
  }, [favoriteEvents]);

  useEffect(() => {
    localStorage.setItem('favorites-blogs', JSON.stringify(favoriteBlogs));
  }, [favoriteBlogs]);

  // Функции для маршрутов
  const addFavoriteRoute = (route: Omit<FavoriteRoute, 'addedAt'>) => {
    // Сохраняем переданные категории, иначе выводим из tags/purpose
    const incoming: any = route as any;
    const tags: string[] = Array.isArray(incoming.tags) ? incoming.tags : [];
    const inferredPurpose = incoming.purpose
      || incoming.category
      || (tags.includes('post') ? 'post'
          : tags.includes('blog') ? 'blog'
          : tags.includes('event') ? 'event'
          : 'personal');
    const categories = incoming.categories || {
      personal: true,
      post: inferredPurpose === 'post' || tags.includes('post'),
      blog: inferredPurpose === 'blog' || tags.includes('blog'),
      event: inferredPurpose === 'event' || tags.includes('event')
    };
    const safePoints = Array.isArray(incoming.points) ? incoming.points : [];
    const newRoute: FavoriteRoute = {
      ...(incoming as any),
      categories,
      purpose: inferredPurpose,
      category: incoming.category || inferredPurpose,
      points: safePoints,
      addedAt: new Date()
    };
    setFavoriteRoutes(prev => [...prev, newRoute]);
  };

  const removeFavoriteRoute = (id: string) => {
    setFavoriteRoutes(prev => prev.filter(route => route.id !== id));
  };

  const updateFavoriteRoute = (id: string, updates: Partial<FavoriteRoute>) => {
    setFavoriteRoutes(prev => prev.map(route => 
      route.id === id ? { ...route, ...updates } : route
    ));
  };

  const isRouteFavorite = (id: string) => {
    return favoriteRoutes.some(route => route.id === id);
  };

  const clearAllRoutes = () => {
    setFavoriteRoutes([]);
    localStorage.removeItem('favorites-routes');
  };

  // Функции для мест
  const addFavoritePlace = (place: Omit<FavoritePlace, 'addedAt'>) => {
    const newPlace: FavoritePlace = {
      ...place,
      addedAt: new Date()
    };
    setFavoritePlaces(prev => [...prev, newPlace]);
  };

  const removeFavoritePlace = (id: string) => {
    setFavoritePlaces(prev => prev.filter(place => place.id !== id));
  };

  const updateFavoritePlace = (id: string, updates: Partial<FavoritePlace>) => {
    setFavoritePlaces(prev => prev.map(place => 
      place.id === id ? { ...place, ...updates } : place
    ));
  };

  const isPlaceFavorite = (id: string) => {
    return favoritePlaces.some(place => place.id === id);
  };

  // Функции для событий
  const addFavoriteEvent = (event: Omit<FavoriteEvent, 'addedAt'>) => {
    const newEvent: FavoriteEvent = {
      ...event,
      addedAt: new Date()
    };
    setFavoriteEvents(prev => [...prev, newEvent]);
  };

  const removeFavoriteEvent = (id: string) => {
    setFavoriteEvents(prev => prev.filter(event => event.id !== id));
  };

  const isEventFavorite = (id: string) => {
    return favoriteEvents.some(event => event.id === id);
  };

  // Функции для блогов
  const addFavoriteBlog = (blog: Omit<FavoriteBlog, 'publishedAt'>) => {
    const newBlog: FavoriteBlog = {
      ...blog,
      publishedAt: new Date()
    };
    setFavoriteBlogs(prev => [...prev, newBlog]);
  };

  const removeFavoriteBlog = (id: string) => {
    setFavoriteBlogs(prev => prev.filter(blog => blog.id !== id));
  };

  const isBlogFavorite = (id: string) => {
    return favoriteBlogs.some(blog => blog.id === id);
  };

  // Статистика
  const getFavoritesStats = () => {
    return {
      totalRoutes: favoriteRoutes.length,
      totalPlaces: favoritePlaces.length,
      totalEvents: favoriteEvents.length,
      totalBlogs: favoriteBlogs.length,
      totalItems: favoriteRoutes.length + favoritePlaces.length + favoriteEvents.length + favoriteBlogs.length
    };
  };



  return (
    <FavoritesContext.Provider
      value={{
        favoriteRoutes,
        addFavoriteRoute,
        removeFavoriteRoute,
        updateFavoriteRoute,
        isRouteFavorite,
        clearAllRoutes,
        favoritePlaces,
        addFavoritePlace,
        removeFavoritePlace,
        updateFavoritePlace,
        isPlaceFavorite,
        favoriteEvents,
        addFavoriteEvent,
        removeFavoriteEvent,
        isEventFavorite,
        favoriteBlogs,
        addFavoriteBlog,
        removeFavoriteBlog,
        isBlogFavorite,
        getFavoritesStats,
        // Совместимый API для Map.tsx и FavoritesPanel
        favorites: favoritePlaces.map(place => ({
          id: place.id,
          title: place.name,
          latitude: place.coordinates[0],
          longitude: place.coordinates[1],
          category: place.type,
          address: place.location
        })),
        setFavorites: (newFavorites: any) => {
          // Если это функция (как в setState), вызываем её с текущим состоянием
          if (typeof newFavorites === 'function') {
            setFavoritePlaces(prev => {
              const updatedFavorites = newFavorites(prev.map(place => ({
                id: place.id,
                title: place.name,
                latitude: place.coordinates[0],
                longitude: place.coordinates[1],
                category: place.type,
                address: place.location,
                rating: place.rating
              })));
              
              // Преобразуем обратно в FavoritePlace
              const newPlaces: FavoritePlace[] = updatedFavorites.map((marker: any) => ({
                id: marker.id,
                name: marker.title || marker.name || 'Без названия',
                location: marker.address || marker.description || '',
                type: marker.category || 'other',
                rating: marker.rating || 0,
                addedAt: new Date(),
                coordinates: [marker.latitude, marker.longitude]
              }));
              
              return newPlaces;
            });
          } else if (Array.isArray(newFavorites)) {
            // Если это массив, заменяем полностью
            const newPlaces: FavoritePlace[] = newFavorites.map((marker: any) => ({
              id: marker.id,
              name: marker.title || marker.name || 'Без названия',
              location: marker.address || marker.description || '',
              type: marker.category || 'other',
              rating: marker.rating || 0,
              addedAt: new Date(),
              coordinates: [marker.latitude, marker.longitude],
              latitude: marker.latitude,
              longitude: marker.longitude,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              categories: {
                personal: true,
                post: false,
                blog: false,
                event: false
              },
              purpose: 'personal', // Оставляем для совместимости
              tags: [],
              description: marker.description || '',
              visibility: 'private',
              usageCount: 0,
              relatedContent: {}
            }));
            setFavoritePlaces(newPlaces);
          }
        },
        clearDuplicates: () => {
          // Удаляем дубликаты по ID
          setFavoritePlaces(prev => {
            
            const seen = new Set();
            return prev.filter(place => {
              if (seen.has(place.id)) {
                return false;
              }
              seen.add(place.id);
              return true;
            });
          });
        },
        addToFavorites: (marker: any, category: string = 'personal') => {
          // Проверяем, что метка не уже в избранном
          const isAlreadyFavorite = favoritePlaces.some(place => place.id === marker.id);
          if (isAlreadyFavorite) {
            return;
          }
          
          // Создаем новое место из метки
          const newPlace: FavoritePlace = {
            id: marker.id,
            name: marker.title || marker.name || 'Без названия',
            location: marker.address || marker.description || '',
            type: marker.category || 'other',
            rating: marker.rating || 0,
            addedAt: new Date(),
            coordinates: [marker.latitude, marker.longitude],
            latitude: marker.latitude,
            longitude: marker.longitude,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            
            // Новые поля для категоризации
            categories: {
              personal: true,
              post: category === 'post',
              blog: category === 'blog',
              event: category === 'event'
            },
            purpose: category as 'personal' | 'blog' | 'post' | 'event' | 'draft', // Оставляем для совместимости
            tags: [],
            description: marker.description || '',
            visibility: 'private',
            usageCount: 0,
            relatedContent: {}
          };
          
          setFavoritePlaces(prev => [...prev, newPlace]);
        },
        // Глобальное состояние выбранных чекбоксов
        selectedMarkerIds,
        setSelectedMarkerIds,
        // Открытость панели избранного
        favoritesOpen,
        setFavoritesOpen,
      } as any}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (context === undefined) {
    // Возвращаем заглушку вместо undefined для предотвращения блокировки рендеринга
    return {
      favoriteRoutes: [],
      favoritePlaces: [],
      favoriteEvents: [],
      favoriteBlogs: [],
      addFavoriteRoute: () => {},
      removeFavoriteRoute: () => {},
      updateFavoriteRoute: () => {},
      isRouteFavorite: () => false,
      clearAllRoutes: () => {},
      addFavoritePlace: () => {},
      removeFavoritePlace: () => {},
      updateFavoritePlace: () => {},
      isPlaceFavorite: () => false,
      addFavoriteEvent: () => {},
      removeFavoriteEvent: () => {},
      isEventFavorite: () => false,
      addFavoriteBlog: () => {},
      removeFavoriteBlog: () => {},
      isBlogFavorite: () => false,
      getFavoritesStats: () => ({ 
        routes: 0, 
        places: 0, 
        events: 0, 
        blogs: 0,
        totalItems: 0,
        totalRoutes: 0,
        totalPlaces: 0,
        totalEvents: 0
      }),
      clearDuplicates: () => {},
      addToFavorites: () => {},
      favorites: [],
      setFavorites: () => {},
      selectedMarkerIds: [],
      setSelectedMarkerIds: () => {},
      favoritesOpen: false,
      setFavoritesOpen: () => {},
    };
  }
  return context;
};
