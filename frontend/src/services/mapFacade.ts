import type {
  MapContext,
  MapFacadeDependencies,
  IMapRenderer,
  GeoPoint,
  UnifiedMarker,
  PersistedRoute,
  TrackedRoute,
  CalendarEvent,
  FavoriteItem,
  MapMarker,
  Route,
  RouteStats,
  Bounds,
  MapAnalyticsEvent,
  MapActionButton,
  DraftPost,
  DraftMarker,
  DraftRoute,
  DraftEvent,
  DateRange,
} from './map_facade/IMapRenderer';

// Адаптеры карт
import { OSMMapRenderer } from './map_facade/adapters/OSMMapRenderer';
import { YandexPlannerRenderer } from './map_facade/adapters/YandexPlannerRenderer';
import { MarbleGLRenderer } from './map_facade/adapters/MarbleGLRenderer';
import { OfflineOSMRenderer } from './map_facade/adapters/OfflineOSMRenderer';

// Утилиты маркеров
// Попытка импортировать утилиту категорий — если модуль недоступен при сборке,
// используем локальный fallback, который будет заменён реальной реализацией позже.
let getCategoryByKey: (key: string | undefined) => { id: string; color?: string; icon?: string } = (k) => ({ id: k || 'other', color: '#3B82F6', icon: 'map-pin' });
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mc = require('../../constants/markerCategories');
  if (mc && mc.getCategoryByKey) getCategoryByKey = mc.getCategoryByKey;
} catch (e) {
  // fallback already defined
}

export class MapContextFacade {
  private activeContext: MapContext = 'osm';
  private isOnline = true;
  private currentRenderer: IMapRenderer | null = null;

  private splitScreenState = {
    left: 'osm' as MapContext | 'calendar',
    right: null as MapContext | 'planner' | null,
  };

  // GPS-трекинг
  private trackingActive = false;
  private trackingPoints: GeoPoint[] = [];
  private trackingStartTime: Date | null = null;
  private trackingPaused = false;
  private trackingPausedTime = 0;
  private geoLocationWatchId: number | null = null;

  // Зависимости (DI)
  private readonly deps: MapFacadeDependencies;

  constructor(dependencies: MapFacadeDependencies) {
    this.deps = dependencies;
    this.switchToRenderer(this.activeContext);
  }

  // === 3.1. Управление состоянием ===

  setActiveContext(context: MapContext): void {
    if (this.activeContext === context) return;
    const prev = this.activeContext;
    this.activeContext = context;
    this.switchToRenderer(context);
    this.trackMapEvent({
      action: 'context_switch',
      from: prev,
      to: context,
    });
  }

  setOnlineMode(isOnline: boolean): void {
    if (this.isOnline === isOnline) return;
    this.isOnline = isOnline;
    this.switchToRenderer(this.activeContext);
  }

  isOfflineCapable(): boolean {
    return this.deps.accessControlService.isPremium() && this.hasDownloadedRegions();
  }

  private hasDownloadedRegions(): boolean {
    return this.deps.storageService.getDownloadedRegions().length > 0;
  }

  private switchToRenderer(context: MapContext): void {
    this.currentRenderer?.destroy();

    if (!this.isOnline && context === 'offline') {
      if (this.isOfflineCapable()) {
        this.currentRenderer = new OfflineOSMRenderer();
      }
      return;
    }

    if (!this.isOnline) return;

    switch (context) {
      case 'osm':
        this.currentRenderer = new OSMMapRenderer();
        break;
      case 'planner':
        this.currentRenderer = new YandexPlannerRenderer();
        break;
      case 'posts':
        this.currentRenderer = new MarbleGLRenderer();
        break;
      case 'offline':
        if (this.isOfflineCapable()) {
          this.currentRenderer = new OfflineOSMRenderer();
        }
        break;
      default:
        this.currentRenderer = null;
    }
  }

  // === 3.2. Единое избранное ===

  addToFavorites(item: UnifiedMarker | PersistedRoute | { id: string; coordinates: GeoPoint; type: 'event' }): void {
    this.deps.storageService.addToFavorites?.(item as any);
    this.trackMapEvent({ action: 'favorite_added', context: this.activeContext, coordinates: (item as any).coordinates });
  }

  getFavorites(): FavoriteItem[] {
    return this.deps.storageService.getFavorites?.() ?? [];
  }

  removeFromFavorites(itemId: string): void {
    this.deps.storageService.removeFromFavorites?.(itemId);
  }

  // === 3.3. Посты (онлайн + offline) ===

  async createPost(draft: DraftPost): Promise<void> {
    if (!this.isOnline) {
      await this.deps.offlineContentQueue.saveDraft?.('post', draft);
      return;
    }
    await this.deps.moderationService.submitPost?.(draft);
    this.registerGamifiedAction('create_post', { hasPhoto: !!draft.photos?.length });
    this.deps.activityService.recordActivity?.({
      type: 'post_created',
      metadata: { coordinates: draft.coordinates },
    });
  }

  async attachGeoToPost(postId: string, coordinates: GeoPoint): Promise<void> {
    // логика привязки
    this.trackMapEvent({ action: 'geo_attached', context: this.activeContext, coordinates });
  }

  async syncPendingPosts(): Promise<void> {
    await this.deps.offlineContentQueue.syncPosts?.();
  }

  // === 3.4. Маршруты ===

  async planRoute(waypoints: GeoPoint[]): Promise<PersistedRoute> {
    if (this.activeContext !== 'planner' || !this.isOnline) {
      throw new Error('Route planning is only available in PLANNER context and online');
    }
    const route = await (this.currentRenderer as YandexPlannerRenderer).planRoute(waypoints);
    this.saveRoute(route);
    return route;
  }

  displayRoute(route: PersistedRoute): void {
    this.currentRenderer?.renderRoute(route);
  }

  saveRoute(route: PersistedRoute): void {
    this.deps.storageService.saveRoute?.(route);
  }

  // === 3.5. GPS-трекинг (премиум) ===

  startTracking(): void {
    if (!this.deps.accessControlService.isPremium()) {
      throw new Error('GPS tracking is premium-only');
    }
    this.trackingActive = true;
    this.trackingPoints = [];
    this.trackingStartTime = new Date();
    // Здесь — navigator.geolocation.watchPosition → сохранять в this.trackingPoints
  }

  async stopTracking(): Promise<TrackedRoute> {
    this.trackingActive = false;
    const now = new Date();
    const duration = this.trackingStartTime ? now.getTime() - this.trackingStartTime.getTime() : 0;

    const track: TrackedRoute = {
      id: crypto.randomUUID(),
      points: [...this.trackingPoints],
      startTime: this.trackingStartTime!,
      endTime: now,
      distance: 0, // рассчитывается позже
      duration,
      metadata: { recordingMode: 'foot', accuracy: 10 },
    };
    return track;
  }

  exportTrack(track: TrackedRoute, format: 'gpx' | 'kml' | 'geojson'): Blob {
    if (!this.deps.accessControlService.isPremium()) {
      throw new Error('Export is premium-only');
    }
    // Реализация экспорта
    return new Blob([JSON.stringify(track)], { type: 'application/json' });
  }

  // === 3.6. Offline-данные ===

  async downloadRegion(regionId: string): Promise<void> {
    if (!this.deps.accessControlService.isPremium()) {
      throw new Error('Region download is premium-only');
    }
    await this.deps.storageService.downloadRegion?.(regionId);
  }

  getDownloadedRegions(): string[] {
    return this.deps.storageService.getDownloadedRegions?.() ?? [];
  }

  async deleteRegion(regionId: string): Promise<void> {
    await this.deps.storageService.deleteRegion?.(regionId);
  }

  // === Поддержка старого API (Фаза 3) ===

  setCenter(coord: [number, number], zoom?: number): void {
    this.currentRenderer?.setView({ lat: coord[0], lon: coord[1] }, zoom ?? 13);
  }

  addMarker(marker: MapMarker): void {
    const category = marker.category ? getCategoryByKey(marker.category) : null;
    const unified: UnifiedMarker = {
      id: marker.id || crypto.randomUUID(),
      coordinates: { lat: marker.lat, lon: marker.lon },
      type: marker.type || 'marker',
      shape: marker.type === 'post' ? 'droplet' : 'circle',
      color: category?.color || '#3B82F6',
      icon: category?.icon || 'map-pin',
      size: 'medium',
    };
    this.currentRenderer?.renderMarkers([unified]);
  }

  removeMarker(id: string): void {
    // TODO: реализовать при необходимости
  }

  drawRoute(route: Route): void {
    const persisted: PersistedRoute = {
      id: route.id || crypto.randomUUID(),
      waypoints: route.points.map((p: [number, number]) => ({ lat: p[0], lon: p[1] })),
      geometry: route,
      distance: 0,
      duration: 0,
      createdAt: new Date(),
    };
    this.currentRenderer?.renderRoute(persisted);
  }

  removeRoute(id: string): void {
    // TODO
  }

  clear(): void {
    this.currentRenderer?.clear?.();
  }

  getBounds(): Bounds | null {
    return null; // заглушка
  }

  getCenter(): [number, number] | null {
    return null; // заглушка
  }

  onClick(handler: (latLng: [number, number]) => void): void {
    // Пробрасывается в рендерер, если поддерживается
  }

  onRouteStats(handler: (stats: RouteStats) => void): void {
    // Используется только в YandexPlannerRenderer
  }

  onRouteGeometry(handler: (coords: Array<[number, number]>) => void): void {
    // Используется только в YandexPlannerRenderer
  }

  fitBounds(bounds: Bounds, padding = 24): void {
    // заглушка
  }

  limitBounds(bounds: Bounds): void {
    // заглушка
  }

  // === Интеграции ===

  async getEventsForMap(dateRange: DateRange, bounds?: Bounds): Promise<CalendarEvent[]> {
    return this.deps.eventsStore.getEvents?.(dateRange) ?? [];
  }

  highlightEventOnMap(eventId: string): void {
    // пульсация — зависит от рендерера
  }

  async saveOfflineDraft(
    type: 'post' | 'marker' | 'route' | 'event',
    draft: DraftPost | DraftMarker | DraftRoute | DraftEvent
  ): Promise<void> {
    await this.deps.offlineContentQueue.saveDraft?.(type, draft);
  }

  async getOfflineDrafts(type?: string): Promise<any[]> {
    return this.deps.offlineContentQueue.getDrafts?.(type) ?? [];
  }

  async syncAllOfflineContent(): Promise<void> {
    await this.deps.offlineContentQueue.syncAll?.();
  }

  async registerGamifiedAction(action: string, metadata?: any): Promise<void> {
    if (this.deps.gamificationFacade.isActionRateLimited?.(action)) {
      throw new Error('Action rate limit exceeded');
    }
    await this.deps.gamificationFacade.recordAction?.(action, metadata);
  }

  trackMapEvent(event: MapAnalyticsEvent): void {
    this.deps.analyticsOrchestrator.trackMapInteraction?.(event);
  }

  getActionButtonsConfig(): MapActionButton[] {
    return [
      { id: 'settings', icon: 'settings', tooltip: 'Настройки карты' },
      { id: 'favorites', icon: 'star', tooltip: 'Избранное', badge: this.getFavorites().length },
      { id: 'legend', icon: 'map', tooltip: 'Легенда' },
      { id: 'add-marker', icon: 'map-pin', tooltip: 'Добавить метку', active: true },
    ];
  }

  // === Двухоконный режим ===

  setCombinedMode(mode: 'calendar+map' | 'calendar+planner'): void {
    if (mode === 'calendar+map') {
      this.splitScreenState = { left: 'calendar', right: 'osm' };
      this.setActiveContext('osm');
    } else if (mode === 'calendar+planner') {
      this.splitScreenState = { left: 'calendar', right: 'planner' };
      this.setActiveContext('planner');
    }
  }
}