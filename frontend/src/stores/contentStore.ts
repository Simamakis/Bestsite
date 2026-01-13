import { create } from 'zustand';
import { startTransition } from 'react';
import { subscribeWithSelector } from 'zustand/middleware';

export type ContentId = string | null;

export type ContentType = 
  | 'map' 
  | 'planner' 
  | 'calendar' 
  | 'posts' 
  | 'chat' 
  | 'feed' 
  | 'friends' 
  | 'profile' 
  | 'test'
  | null;

interface ContentState {
  // Состояние панелей
  leftContent: ContentType;
  rightContent: ContentType;
  
  // Мобильная версия
  isMobile: boolean;
  
  // Методы для управления левой панелью
  setLeftContent: (content: ContentType) => void;
  openLeftPanel: (content: ContentType) => void;
  closeLeftPanel: () => void;
  toggleLeftPanel: (content: ContentType) => void;
  
  // Методы для управления правой панелью
  setRightContent: (content: ContentType) => void;
  openRightPanel: (content: ContentType) => void;
  closeRightPanel: () => void;
  toggleRightPanel: (content: ContentType) => void;
  
  // Методы для управления мобильной версией
  setIsMobile: (isMobile: boolean) => void;
  
  // Сброс всех панелей
  resetAllPanels: () => void;
  
  // Получить активный контент (для мобильной версии)
  getActiveContent: () => ContentType;
}

// Правило: что-то одно всегда активно
// Если закрываем правую панель и нет левой - открываем посты
// Если закрываем левую панель и нет правой - открываем посты

export const useContentStore = create<ContentState>()(
  subscribeWithSelector((set, get) => ({
    // Начальное состояние - при загрузке открываем только посты
    leftContent: null,
    rightContent: 'posts',
    isMobile: typeof window !== 'undefined' ? window.innerWidth < 768 : false,
    
    // Установка левого контента
    // КРИТИЧНО: Атомарное обновление - один set() для предотвращения мигания
    setLeftContent: (content: ContentType) => {
      startTransition(() => {
        const currentRight = get().rightContent;
        // Атомарное обновление обеих панелей в одном set()
        set({ 
          leftContent: content,
          // Если нет правого контента - открываем посты
          rightContent: currentRight || 'posts'
        });
      });
    },
    
    // Открытие левой панели
    // КРИТИЧНО: Атомарное обновление - один set() для предотвращения мигания
    openLeftPanel: (content: ContentType) => {
      if (!content) return;
      startTransition(() => {
        const currentRight = get().rightContent;
        set({ 
          leftContent: content,
          rightContent: currentRight || 'posts'
        });
      });
    },
    
    // Закрытие левой панели
    // КРИТИЧНО: Атомарное обновление
    closeLeftPanel: () => {
      startTransition(() => {
        const currentRight = get().rightContent;
        set({ 
          leftContent: null,
          rightContent: currentRight || 'posts'
        });
      });
    },
    
    // Переключение левой панели
    // КРИТИЧНО: Атомарное обновление
    toggleLeftPanel: (content: ContentType) => {
      const state = get();
      const current = state.leftContent;

      startTransition(() => {
        // Если уже активна - закрываем
        if (current === content) {
          if (state.rightContent) {
            set({ leftContent: null });
          }
          return;
        }

        // Открываем новую панель - атомарное обновление
        set({ 
          leftContent: content,
          rightContent: state.rightContent || 'posts'
        });
      });
    },
    
    // Установка правого контента
    setRightContent: (content: ContentType) => {
      startTransition(() => {
        set({ rightContent: content });
      });
    },
    
    // Открытие правой панели
    openRightPanel: (content: ContentType) => {
      if (!content) return;
      startTransition(() => {
        set({ rightContent: content });
      });
    },
    
    // Закрытие правой панели — теперь разрешаем закрывать всегда
    // чтобы пользователь мог оставить только карту на экране.
    closeRightPanel: () => {
      startTransition(() => {
        set({ rightContent: null });
      });
    },
    
    // Переключение правой панели
    toggleRightPanel: (content: ContentType) => {
      const state = get();
      const current = state.rightContent;

      startTransition(() => {
        // Если текущая панель совпадает с запрошенной — закрываем её
        if (current === content) {
          set({ rightContent: null });
          return;
        }

        // Иначе открываем новую правую панель
        set({ rightContent: content });
      });
    },
    
    // Установка мобильной версии
    setIsMobile: (isMobile: boolean) => {
      set({ isMobile });
    },
    
    // Сброс всех панелей
    resetAllPanels: () => {
      startTransition(() => {
        set({ leftContent: null, rightContent: null });
      });
    },
    
    // Получить активный контент (для мобильной версии)
    getActiveContent: () => {
      const { leftContent, rightContent, isMobile } = get();
      if (isMobile) {
        // На мобильной версии показываем только один контент
        return rightContent || leftContent || 'posts';
      }
      // На десктопе возвращаем правый контент (если есть левый, то показываем оба)
      return rightContent || 'posts';
    },
  }))
);

// Инициализация мобильной версии при загрузке
if (typeof window !== 'undefined') {
  const checkMobile = () => {
    useContentStore.getState().setIsMobile(window.innerWidth < 768);
  };
  
  checkMobile();
  window.addEventListener('resize', checkMobile);
}

