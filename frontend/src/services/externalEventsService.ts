export interface ExternalEvent {
  id: string;
  title: string;
  description?: string;
  start_date: string;
  end_date?: string;
  location?: {
    address?: string;
    city?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  };
  category?: string;
  image_url?: string;
  url?: string;
  source: 'yandex' | 'afisha' | 'timepad' | 'vk' | 'dgis' | 'local';
  attendees_count?: number;
  price?: string;
  organizer?: string;
}

export interface EventSearchParams {
  location?: string;
  latitude?: number;
  longitude?: number;
  radius?: number; // в км
  start_date?: string;
  end_date?: string;
  category?: string;
  query?: string;
  limit?: number;
}

class ExternalEventsService {

  // Поиск событий из всех источников
  async searchEvents(params: EventSearchParams): Promise<ExternalEvent[]> {
    const promises = [
      this.searchTimepadEvents(params),
      this.searchVkEvents(params),
      this.searchDgisPlaces(params)
    ];

    try {
      const results = await Promise.allSettled(promises);
      const events: ExternalEvent[] = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          events.push(...result.value);
        } else {
          }
      });

      const deduplicated = this.deduplicateEvents(events);
      return deduplicated;
    } catch (error) {
      return [];
    }
  }

  // Поиск событий в TimePad (без аутентификации)
  private async searchTimepadEvents(params: EventSearchParams): Promise<ExternalEvent[]> {
    try {
      const queryParams = new URLSearchParams({
        limit: (params.limit || 20).toString(),
        skip: '0',
        fields: 'name,description_short,starts_at,ends_at,location,poster_image,price_min,price_max,organization,registration_count'
      });

      // Поиск по ключевым словам
      if (params.query) {
        queryParams.append('keywords', params.query);
      }

      // Поиск по городам
      if (params.location) {
        queryParams.append('cities', params.location);
      }

      // Фильтр по дате (события в ближайшие 30 дней)
      const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      queryParams.append('starts_at_min', new Date().toISOString());
      queryParams.append('starts_at_max', futureDate.toISOString());

      // Только публичные события
      queryParams.append('access_statuses', 'public');
      queryParams.append('moderation_statuses', 'featured,shown');

      const response = await fetch(
        `https://api.timepad.ru/v1/events?${queryParams}`
      );

      if (!response.ok) {
        throw new Error(`TimePad API error: ${response.status}`);
      }

      const data = await response.json();
      return data.values?.map((event: any) => ({
        id: `timepad_${event.id}`,
        title: event.name,
        description: event.description_short,
        start_date: event.starts_at,
        end_date: event.ends_at,
        location: event.location ? { 
          address: event.location.address,
          city: event.location.city,
          latitude: event.location.coordinates?.lat,
          longitude: event.location.coordinates?.lon
        } : undefined,
        source: 'timepad' as const,
        url: `https://timepad.ru/event/${event.id}`,
        image_url: event.poster_image?.default_url,
        price: event.price_min ? `${event.price_min} - ${event.price_max} ₽` : 'Бесплатно',
        organizer: event.organization?.name,
        attendees_count: event.registration_count
      })) || [];
    } catch (error) {
      return [];
    }
  }

  // Поиск событий ВКонтакте (публичный доступ)
  private async searchVkEvents(params: EventSearchParams): Promise<ExternalEvent[]> {
    try {
      // Используем публичный поиск по группам событий
      const queryParams = new URLSearchParams({
        v: '5.131',
        q: params.query || 'мероприятия события',
        type: 'group',
        count: (params.limit || 20).toString()
      });

      if (params.location) {
        queryParams.append('city', params.location);
      }

      const response = await fetch(
        `https://api.vk.com/method/groups.search?${queryParams}`
      );

      if (!response.ok) throw new Error(`VK API error: ${response.status}`);

      const data = await response.json();
      return data.response?.items?.map((group: any) => ({
        id: `vk_${group.id}`,
        title: group.name,
        description: group.description || `Группа: ${group.name}`,
        start_date: new Date().toISOString(),
        source: 'vk' as const,
        url: `https://vk.com/${group.screen_name}`,
        image_url: group.photo?.photo_100,
        organizer: group.name
      })) || [];
    } catch (error) {
      return [];
    }
  }

  // Поиск мест в 2GIS (публичный доступ)
  private async searchDgisPlaces(params: EventSearchParams): Promise<ExternalEvent[]> {
    try {
      // Используем поиск по категориям, связанным с событиями
      const eventCategories = ['культурные центры', 'театры', 'кинотеатры', 'музеи', 'концертные залы'];
      
      const results: ExternalEvent[] = [];
      
      for (const category of eventCategories) {
        try {
          const queryParams = new URLSearchParams({
            q: `${category} ${params.location || 'Москва'}`,
            type: 'branch',
            fields: 'items.point,items.name,items.address,items.rubrics'
          });

          const response = await fetch(
            `https://catalog.api.2gis.com/3.0/items?${queryParams}`
          );

          if (response.ok) {
            const data = await response.json();
            
            const places = data.result?.items?.slice(0, 5)?.map((place: any) => ({
              id: `dgis_${place.id}`,
              title: place.name,
              description: `Место проведения: ${place.address_name}`,
              start_date: new Date().toISOString(),
              location: {
                address: place.address_name,
                city: place.address_name?.split(',')[0],
                latitude: place.point?.lat,
                longitude: place.point?.lon
              },
              source: 'dgis' as const,
              url: `https://2gis.ru/search/${encodeURIComponent(place.name)}`,
              organizer: place.rubrics?.[0]?.name
            })) || [];
            
            results.push(...places);
          }
        } catch (error) {
          }
      }
      
      return results.slice(0, params.limit || 20);
    } catch (error) {
      return [];
    }
  }

  // Удаление дубликатов событий
  private deduplicateEvents(events: ExternalEvent[]): ExternalEvent[] {
    const seen = new Set<string>();
    return events.filter(event => {
      const key = `${event.title}_${event.start_date}_${event.location?.address}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  // Получение категорий событий
  async getEventCategories(): Promise<{ id: string; name: string; icon?: string }[]> {
    return [
      { id: 'music', name: 'Музыка', icon: '🎵' },
      { id: 'sports', name: 'Спорт', icon: '⚽' },
      { id: 'business', name: 'Бизнес', icon: '💼' },
      { id: 'technology', name: 'Технологии', icon: '💻' },
      { id: 'food', name: 'Еда и напитки', icon: '🍽️' },
      { id: 'art', name: 'Искусство', icon: '🎨' },
      { id: 'education', name: 'Образование', icon: '📚' },
      { id: 'travel', name: 'Путешествия', icon: '✈️' },
      { id: 'health', name: 'Здоровье', icon: '🏥' },
      { id: 'family', name: 'Семья', icon: '👨‍👩‍👧‍👦' }
    ];
  }

  // Сохранение события в локальную базу
  async saveEventToLocal(event: ExternalEvent): Promise<boolean> {
    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: event.title,
          description: event.description,
          date: event.start_date,
          end_date: event.end_date,
          location: event.location?.address,
          latitude: event.location?.latitude,
          longitude: event.location?.longitude,
          category: event.category,
          external_id: event.id,
          external_source: event.source,
          external_url: event.url,
          image_url: event.image_url,
          attendees_count: event.attendees_count,
          price: event.price,
          organizer: event.organizer
        })
      });

      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

export const externalEventsService = new ExternalEventsService();
