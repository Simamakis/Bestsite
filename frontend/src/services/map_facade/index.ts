import { MapContextFacade } from './MapContextFacade';
import type {
  MapConfig,
  MapMarker,
  Route,
  RouteStats,
  Bounds,
  MapContext,
  DateRange,
  GeoPoint,
  PersistedRoute,
  UnifiedMarker,
  MapFacadeDependencies,
} from './IMapRenderer';

// Реальные сервисы из проекта (если доступны)
import { gamificationFacade } from '../gamificationFacade';
import { offlineContentQueue } from '../offlineContentQueue';
import { offlineService } from '../offlineService';
import { activityService } from '../activityService';
import moderationService from '../moderationService';
import { analyticsOrchestrator } from '../../analytics/services/analyticsOrchestrator';
import * as eventService from '../eventService';
import { storageService } from '../storageService';

const defaultDeps: MapFacadeDependencies = {
  accessControlService: { isPremium: () => true },
  storageService: {
    getDownloadedRegions: () => [],
    addToFavorites: () => Promise.resolve(),
    getFavorites: () => [],
    removeFromFavorites: () => Promise.resolve(),
    saveRoute: () => Promise.resolve(),
    downloadRegion: () => Promise.resolve(),
    deleteRegion: () => Promise.resolve()
  },
  offlineContentQueue: {
    saveDraft: () => Promise.resolve(),
    syncPosts: () => Promise.resolve(),
    getDrafts: () => Promise.resolve([]),
    syncAll: () => Promise.resolve()
  },
  moderationService: { submitPost: () => Promise.resolve() },
  eventsStore: { getEvents: () => Promise.resolve([]) },
  gamificationFacade: {
    recordAction: () => Promise.resolve(),
    isActionRateLimited: () => false
  },
  activityService: { recordActivity: () => {} },
  analyticsOrchestrator: { trackMapInteraction: () => {} },
  notificationService: { notify: () => {} },
  userService: { getCurrentUser: () => ({ id: 'test' }) }
};

let mapFacadeInstance: MapContextFacade | null = null;

export const mapFacade = (() => {
  return () => {
    if (mapFacadeInstance) return mapFacadeInstance;

    try {
      mapFacadeInstance = new MapContextFacade(defaultDeps);
      return mapFacadeInstance;
    } catch (e) {
      console.error('Failed to instantiate MapContextFacade:', e);
      throw e;
    }
  };
})();
export { MapContextFacade };
export type { MapConfig, MapMarker, Route, RouteStats, Bounds, MapContext, DateRange, GeoPoint, PersistedRoute, UnifiedMarker, MapFacadeDependencies };

// Ensure exported INTERNAL is the same object attached to the facade instance
((mapFacade as any).INTERNAL as any) = (mapFacade as any).INTERNAL || {};
export const INTERNAL = (mapFacade as any).INTERNAL as any;

export default mapFacade;
