import { MapContextFacade } from './src/services/mapFacade';

// Экспортируем экземпляр фасада
export const mapFacade = MapContextFacade.instance;

// Также экспортируем INTERNAL если нужно
export const INTERNAL = {
  api: {
    map: null
  }
};