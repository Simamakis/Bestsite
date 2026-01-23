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
import { OfflineOSMRenderer } from './map_facade/adapters/OfflineOSMRenderer';

// Утилиты маркеров
// Попытка импортировать утилиту категорий — если модуль недоступен при сборке,
// используем локальный fallback, который будет заменён реальной реализацией позже.
let getCategoryByKey: (key: string | undefined) => { id: string; color?: string; icon?: string } = (k) => ({ id: k || 'other', color: '#3B82F6', icon: 'map-pin' });
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mc = require('../../constants/markerCategories');
  if (mc?.getCategoryByKey) getCategoryByKey = mc.getCategoryByKey;
} catch (e) {
  // fallback already defined, log only if not a module-not-found error
  if (e instanceof Error && !e.message.includes('MODULE_NOT_FOUND')) {
    console.warn('[mapFacade] Failed to load markerCategories:', e.message);
  }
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
  private readonly trackingPaused = false; // unused here but kept for API compatibility
  private readonly trackingPausedTime = 0;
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
    if (this.trackingActive) return;

    this.trackingActive = true;
    this.trackingPoints = [];
    this.trackingStartTime = new Date();

    if (!('geolocation' in navigator)) {
      throw new Error('Geolocation API not available');
    }

    this.geoLocationWatchId = navigator.geolocation.watchPosition(
      (pos) => this.handlePosition(pos),
      (err) => this.deps.notificationService?.notify?.({ type: 'error', title: 'GPS error', message: err.message }),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }

  async stopTracking(): Promise<TrackedRoute> {
    if (!this.trackingActive && this.geoLocationWatchId == null) {
      throw new Error('Tracking is not active');
    }

    this.trackingActive = false;
    if (this.geoLocationWatchId != null) {
      navigator.geolocation.clearWatch(this.geoLocationWatchId);
      this.geoLocationWatchId = null;
    }

    const now = new Date();
    const duration = this.trackingStartTime ? now.getTime() - this.trackingStartTime.getTime() - this.trackingPausedTime : 0;

    const distance = this.calculateDistance(this.trackingPoints);
    const bbox = this.calculateBBox(this.trackingPoints);

    const track: TrackedRoute = {
      id: crypto.randomUUID(),
      points: [...this.trackingPoints],
      startTime: this.trackingStartTime!,
      endTime: now,
      distance,
      duration,
      metadata: { recordingMode: 'foot', accuracy: this.estimateAccuracy(this.trackingPoints) },
      bbox,
    };

    try {
      await this.deps.offlineContentQueue.saveDraft?.('route', { id: track.id, track, isTracked: true });
    } catch (saveError) {
      console.error('[mapFacade] Failed to save draft route, falling back to storage:', saveError instanceof Error ? saveError.message : String(saveError));
      if (this.deps.storageService.saveRoute) { try { this.deps.storageService.saveRoute(track as any); } catch (err) { console.debug('[mapFacade] storageService.saveRoute fallback failed:', err); } }
    }

    return track;
  }

  private handlePosition(pos: GeolocationPosition): void {
    if (!this.trackingActive) return;
    const coords = pos.coords;
    if (coords.accuracy && coords.accuracy > 50) return;

    const point: GeoPoint = { lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy } as any;

    const last = this.trackingPoints.at(-1);
    if (last) {
      const d = this.haversineDistance([last.lat, last.lon], [point.lat, point.lon]);
      if (d < 5) return;
    }

    this.trackingPoints.push(point);
  }

  private haversineDistance(a: [number, number], b: [number, number]): number {
    const toRad = (v: number) => (v * Math.PI) / 180;
    const R = 6371000; // meters
    const dLat = toRad(b[0] - a[0]);
    const dLon = toRad(b[1] - a[1]);
    const lat1 = toRad(a[0]);
    const lat2 = toRad(b[0]);
    const sinDLat = Math.sin(dLat / 2);
    const sinDLon = Math.sin(dLon / 2);
    const aa = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
    const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
    return R * c;
  }

  private calculateDistance(points: GeoPoint[]): number {
    if (!points?.length || points.length < 2) return 0;
    let sum = 0;
    for (let i = 1; i < points.length; i++) {
      const a: [number, number] = [points[i - 1].lat, points[i - 1].lon];
      const b: [number, number] = [points[i].lat, points[i].lon];
      sum += this.haversineDistance(a, b);
    }
    return sum;
  }

  private calculateBBox(points: GeoPoint[]) {
    if (!points || points.length === 0) return null;
    let minLat = Infinity, minLon = Infinity, maxLat = -Infinity, maxLon = -Infinity;
    for (const p of points) {
      if (p.lat < minLat) minLat = p.lat;
      if (p.lon < minLon) minLon = p.lon;
      if (p.lat > maxLat) maxLat = p.lat;
      if (p.lon > maxLon) maxLon = p.lon;
    }
    return { south: minLat, west: minLon, north: maxLat, east: maxLon };
  }

  private estimateAccuracy(points: GeoPoint[]): number {
    if (!points || !points.length) return 0;
    const acc = points.map((p) => (p as any).accuracy || 0).filter(Boolean);
    if (!acc.length) return 0;
    return Math.round(acc.reduce((a, b) => a + b, 0) / acc.length);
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
    try {
      this.currentRenderer?.removeMarker?.(id);
    } catch (error_) {
      console.debug('[mapFacade] removeMarker failed:', error_);
    }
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
    try {
      this.currentRenderer?.removeRoute?.(id);
    } catch (error_) {
      console.debug('[mapFacade] removeRoute failed:', error_);
    }
  }

  clear(): void {
    this.currentRenderer?.clear?.();
  }

  getBounds(): Bounds | null {
    try {
      return (this.currentRenderer as any)?.getBounds?.() ?? null;
    } catch (error_) {
      console.debug('[mapFacade] getBounds failed:', error_);
      return null;
    }
  }

  getCenter(): [number, number] | null {
    try {
      return (this.currentRenderer as any)?.getCenter?.() ?? null;
    } catch (error_) {
      console.debug('[mapFacade] getCenter failed:', error_);
      return null;
    }
  }

  onClick(handler: (latLng: [number, number]) => void): void {
    try {
      const r = this.currentRenderer as any;
      if (r?.onClick) r.onClick(handler);
    } catch (error_) { console.debug('[mapFacade] onClick failed:', error_); }
  }

  onRouteStats(handler: (stats: RouteStats) => void): void {
    try {
      const r = this.currentRenderer as any;
      if (r?.onRouteStats) r.onRouteStats(handler);
    } catch (error_) { console.debug('[mapFacade] onRouteStats failed:', error_); }
  }

  onRouteGeometry(handler: (coords: Array<[number, number]>) => void): void {
    try {
      const r = this.currentRenderer as any;
      if (r?.onRouteGeometry) r.onRouteGeometry(handler);
    } catch (error_) { console.debug('[mapFacade] onRouteGeometry failed:', error_); }
  }

  fitBounds(bounds: Bounds, padding = 24): void {
    try { (this.currentRenderer as any)?.fitBounds?.(bounds, padding); } catch (error_) { console.debug('[mapFacade] fitBounds failed:', error_); }
  }

  limitBounds(bounds: Bounds): void {
    try { (this.currentRenderer as any)?.limitBounds?.(bounds); } catch (error_) { console.debug('[mapFacade] limitBounds failed:', error_); }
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