// Полный реэкспорт правильного фасада из mapFacade.ts
// Этот файл обеспечивает обратную совместимость для импортов из 'mapFacade/index'
// Вся логика находится в mapFacade.ts - единый источник истины

import { mapFacade } from '../mapFacade';

export { 
  mapFacade, 
  type MapProvider, 
  type MapConfig, 
  type MapMarker, 
  type Route, 
  type RouteStats, 
  type Bounds 
} from '../mapFacade';

// INTERNAL доступен через mapFacade.INTERNAL
// Для обратной совместимости создаем простой реэкспорт
export const INTERNAL = (mapFacade as any).INTERNAL || {};
