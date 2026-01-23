# План удаления MapGL/MapLibre из проекта

## 📋 Найденные артефакты для удаления

### 1. **Файлы для удаления полностью:**

#### Компоненты (frontend/src/components):
- `src/components/Posts/MapLibreMap.tsx` — компонент карты MapLibre для постов
  - Импортирует: `react-map-gl/maplibre`, `maplibre-gl/dist/maplibre-gl.css`
  - Используется в: `MiniEventCard.tsx`

#### Сервисы (frontend/src/services):
- `src/services/mapsGLLoader.ts` — загрузчик MapGL
- `src/services/map_facade/mapsglAdapter.ts` — адаптер MapGL
- `src/services/map_facade/adapters/MarbleGLRenderer.ts` — рендерер

#### Другие:
- `src/components/Maps/PostMap.tsx` — карта для постов (использует mapsGLLoader)

---

### 2. **Файлы для редактирования (удаление импортов и логики):**

#### MapContextFacade.ts (src/services/map_facade/):
- **Строка 27:** Удалить `import { MarbleGLRenderer } from './adapters/MarbleGLRenderer';`
- **Строка ~61:** В методе `switchToRenderer()` удалить case для 'posts':
  ```typescript
  case 'posts':
    this.currentRenderer = new MarbleGLRenderer();
    break;
  ```
- **Строка ~230:** В методе `initialize()` удалить из `providerToContext`:
  ```typescript
  mapsgl: 'posts'
  ```

#### mapFacade.ts (src/services/):
- **Строка 27:** Удалить `import { MarbleGLRenderer } from './map_facade/adapters/MarbleGLRenderer';`
- **Аналогичные правки** как в MapContextFacade.ts

#### Posts.tsx (src/pages/):
- **Строка 14:** Удалить `import { loadMapsGL } from '../services/mapsGLLoader';`
- Убрать все вызовы `loadMapsGL()`
- Убрать контекст 'posts' для карты (если используется)

#### MiniEventCard.tsx (src/components/Posts/):
- **Строка 6:** Удалить `import MapLibreMap from './MapLibreMap';`
- Убрать использование `<MapLibreMap />`
- Переделать отображение события на основе существующих карт (Leaflet/Yandex)

---

### 3. **Frontend README.md - обновить документацию:**
- Удалить упоминание **MapsGL/MapLibre GL** из описания провайдеров
- Заменить на описание только Yandex Maps и Leaflet

Текущие строки с MapsGL:
- Строка 33: `- **Интерактивная карта** с поддержкой нескольких провайдеров (Yandex Maps, Leaflet, MapsGL)`
- Строка 113: `- **MapsGL/MapLibre GL** — для постов и встраиваемых карт`
- Строка 182: `│   │   │   └── PostMap.tsx              # Карта в постах (MapsGL)`
- Строка 263-264: Удалить ссылки на `mapsglAdapter.ts` и `mapsGLLoader.ts`
- Строка 529: Обновить описание mapFacade

---

### 4. **package.json (frontend) - удалить зависимости:**

Нужно удалить из dependencies:
```json
"maplibre-gl": "^5.9.0"
"react-map-gl": "^8.0.0" (если используется ТОЛЬКО для MapLibre)
```

Также удалить из package-lock.json:
- `maplibre-gl`
- `@maplibre/*` пакеты
- `@vis.gl/react-maplibre` (если используется ТОЛЬКО для MapLibre)

---

### 5. **IMapRenderer.ts - удалить контекст 'posts':**

В типе `MapContext`:
```typescript
export type MapContext = 'osm' | 'planner' | 'posts' | 'offline' | 'calendar';
```

Изменить на:
```typescript
export type MapContext = 'osm' | 'planner' | 'offline' | 'calendar';
```

---

### 6. **Файлы в README (документация):**

- `frontend/docs/MAP_FACADE_ANALYSIS.md` — обновить (удалить section про MapsGL)
- Другие doc файлы которые ссылаются на MapGL

---

### 7. **Корневой README.md:**

Строки с MapLibre GL:
- Строка 26: `- Интерактивные карты (MapLibre GL)` → удалить
- Строка 57: `- **MapLibre GL** — карты` → удалить

---

## 🔍 Структура проверки функционала (что должно остаться)

Функционал, который был в MapLibre постах, должен быть перемещен:
- ✅ Отображение контента поста прямо на карте Leaflet (`map.tsx`)
- ✅ Отображение контента поста на карте Яндекса (`planner.tsx`)
- ✅ Показ метк и маршрутов на этих картах

---

## 📝 Порядок удаления (рекомендуемый)

1. Обновить типы (IMapRenderer.ts)
2. Удалить логику из MapContextFacade.ts и mapFacade.ts
3. Удалить компонент MiniEventCard → переделать на основе существующих карт
4. Удалить MapLibreMap.tsx и PostMap.tsx
5. Удалить сервисы (mapsglAdapter.ts, mapsGLLoader.ts, MarbleGLRenderer.ts)
6. Обновить Posts.tsx
7. Обновить README файлы
8. Удалить из package.json и запустить `npm install` или `yarn install`

---

## 🎯 Результат

После удаления:
- ✅ Проект станет чище и легче в сборке
- ✅ Снизится bundle size за счет удаления MapLibre
- ✅ Функционал отображения контента полностью перейдет на Leaflet и Яндекс карты
- ✅ Нет потери функциональности — все работает на двух картах
