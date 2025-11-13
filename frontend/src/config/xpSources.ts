/**
 * Конфигурация источников XP
 * ИСКЛЮЧЕНЫ маршруты для предотвращения накруток
 */

import { XPSourceConfig, XPSource } from '../types/gamification';

export const XP_SOURCES: Record<XPSource, XPSourceConfig> = {
  // === СОЗДАНИЕ КОНТЕНТА ===
  post_created: {
    id: 'post_created',
    name: 'Создание поста',
    description: 'За создание нового поста',
    baseAmount: 50,
    category: 'content',
    requiresModeration: true, // Требует одобрения модератором
    cooldown: 60, // 1 минута между постами
    dailyLimit: 20, // Максимум 20 постов в день
  },
  
  post_with_photo: {
    id: 'post_with_photo',
    name: 'Пост с фото',
    description: 'Бонус за пост с фотографией',
    baseAmount: 25,
    category: 'content',
    requiresModeration: true,
  },
  
  post_with_marker: {
    id: 'post_with_marker',
    name: 'Пост с меткой',
    description: 'Бонус за пост с привязанной меткой',
    baseAmount: 30,
    category: 'content',
    requiresModeration: true,
  },
  
  // === СОЗДАНИЕ МЕТОК ===
  marker_created: {
    id: 'marker_created',
    name: 'Создание метки',
    description: 'За создание новой метки на карте',
    baseAmount: 30,
    category: 'content',
    requiresModeration: true,
    cooldown: 30, // 30 секунд между метками
    dailyLimit: 50, // Максимум 50 меток в день
  },
  
  marker_with_photo: {
    id: 'marker_with_photo',
    name: 'Метка с фото',
    description: 'Бонус за метку с фотографией',
    baseAmount: 20,
    category: 'content',
    requiresModeration: true,
  },
  
  marker_with_description: {
    id: 'marker_with_description',
    name: 'Метка с описанием',
    description: 'Бонус за метку с полным описанием',
    baseAmount: 15,
    category: 'content',
    requiresModeration: true,
  },
  
  // === КАЧЕСТВО КОНТЕНТА ===
  quality_high: {
    id: 'quality_high',
    name: 'Высокое качество',
    description: 'За контент с полнотой >80%',
    baseAmount: 10,
    category: 'quality',
    requiresModeration: true,
  },
  
  quality_perfect: {
    id: 'quality_perfect',
    name: 'Идеальное качество',
    description: 'За контент с полнотой >90% и рейтингом >4.5',
    baseAmount: 30,
    category: 'quality',
    requiresModeration: true,
  },
  
  // === МОДЕРАЦИЯ ===
  content_approved: {
    id: 'content_approved',
    name: 'Одобрение модерацией',
    description: 'Бонус за одобренный модератором контент',
    baseAmount: 20,
    category: 'quality',
    requiresModeration: false, // Это само одобрение
  },
  
  // === ЕЖЕДНЕВНЫЕ ЦЕЛИ ===
  daily_goal_completed: {
    id: 'daily_goal_completed',
    name: 'Выполнение цели',
    description: 'За выполнение ежедневной цели',
    baseAmount: 50, // Базовое значение, может варьироваться
    category: 'activity',
    requiresModeration: false,
  },
  
  daily_goals_all: {
    id: 'daily_goals_all',
    name: 'Все цели выполнены',
    description: 'Бонус за выполнение всех ежедневных целей',
    baseAmount: 0, // Процентный бонус, не фиксированная сумма
    category: 'activity',
    requiresModeration: false,
  },
  
  // === ДОСТИЖЕНИЯ ===
  achievement_unlocked: {
    id: 'achievement_unlocked',
    name: 'Разблокировка достижения',
    description: 'XP за разблокированное достижение',
    baseAmount: 50, // Базовое значение, зависит от редкости
    category: 'achievement',
    requiresModeration: false,
  },
  
  // === СТРИК ===
  streak_bonus: {
    id: 'streak_bonus',
    name: 'Бонус стрика',
    description: 'Множитель XP за активность подряд',
    baseAmount: 0, // Процентный множитель
    category: 'activity',
    requiresModeration: false,
  },
};

// Получить конфигурацию источника XP
export function getXPSourceConfig(source: XPSource): XPSourceConfig {
  return XP_SOURCES[source];
}

// Получить базовое количество XP для источника
export function getBaseXP(source: XPSource): number {
  return XP_SOURCES[source]?.baseAmount || 0;
}

// Проверить, требует ли источник модерации
export function requiresModeration(source: XPSource): boolean {
  return XP_SOURCES[source]?.requiresModeration || false;
}

