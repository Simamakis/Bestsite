// Проксируем реэкспорт на сервисный singleton, чтобы разные импорты
// (`../services/mapFacade` и `../mapFacade`) были согласованы.
import { mapFacade as servicesMapFacade, INTERNAL as servicesInternal } from './services/map_facade/index';

export const mapFacade = servicesMapFacade;
export const INTERNAL = servicesInternal || (mapFacade as any)?.INTERNAL || {};