import axios from 'axios';

// Vite автоматически подставит сюда ваш ключ из .env.local
const apiKey = import.meta.env.VITE_OPENROUTESERVICE_API_KEY;

const ORS_API_URL = 'https://api.openrouteservice.org/geocode';

// Создадим удобный интерфейс для найденных мест
export interface Place {
  id: string;
  name: string; // "Владимир"
  label: string; // "Владимир, Владимирская область, Россия"
  coordinates: [number, number]; // [долгота, широта]
}

/**
 * Ищет географические места по текстовому запросу.
 * @param query Текст для поиска (например, "Владимир")
 * @returns Массив найденных мест
 */
const searchPlaces = async (query: string): Promise<Place[]> => {
  // Не делаем запрос, если строка слишком короткая
  if (!query || query.trim().length < 3) {
    return [];
  }

  if (!apiKey) {
    console.error("API-ключ для OpenRouteService не найден. Убедитесь, что он задан в VITE_OPENROUTESERVICE_API_KEY в .env файле и вы перезапустили сервер.");
    return [];
  }

  try {
    const response = await axios.get(`${ORS_API_URL}/autocomplete`, {
      params: {
        api_key: apiKey,
        text: query,
        lang: 'ru', // Искать на русском
        layers: 'locality,region,country', // Искать только города, регионы, страны
        size: 5, // Ограничимся 5 результатами
      },
    });

    if (response.data && response.data.features) {
      // Преобразуем ответ от API в наш удобный формат Place
      const places: Place[] = response.data.features.map((feature: any) => ({
        id: feature.properties.gid, // Уникальный ID от сервиса
        name: feature.properties.name,
        label: feature.properties.label,
        coordinates: feature.geometry.coordinates,
      }));
      return places;
    }
    return [];
  } catch (error) {
    console.error('Ошибка при поиске мест через OpenRouteService:', error);
    return []; // В случае ошибки возвращаем пустой массив, чтобы приложение не падало
  }
};

export const geocodingService = {
  searchPlaces,
};
