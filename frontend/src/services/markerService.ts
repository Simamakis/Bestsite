import { MarkerData } from '../types/marker';
import apiClient from '../api/apiClient'; // Правильный путь к новому файлу

// Тип для данных, приходящих из других модулей (блог, событие и т.д.)
interface ContentSource {
  id: string; // ID самого контента (поста в блоге, события)
  type: 'blog' | 'event' | 'route' | 'chat' | 'attraction' | 'restaurant' | 'hotel' | 'nature' | 'culture' | 'entertainment' | 'transport' | 'service' | 'other';
  title: string;
  location: {
    latitude: number;
    longitude: number;
  };
  creatorId: string;
  hashtags?: string[];
}

const getAllMarkers = async (): Promise<MarkerData[]> => {
  try {
    const response = await apiClient.get('/markers');
    return response.data;
  } catch (error) {
    console.error("Failed to fetch markers:", error);
    throw error;
  }
};

const createMarkerFromContent = async (content: ContentSource): Promise<MarkerData> => {
  try {
    const markerPayload = {
      title: content.title,
      latitude: content.location.latitude,
      longitude: content.location.longitude,
      category: content.type, // Теперь это просто string, что соответствует MarkerData
      creator_id: content.creatorId,
      hashtags: content.hashtags || [],
      content_id: content.id,
      content_type: content.type,
    };
    const response = await apiClient.post('/markers', markerPayload);
    console.log(`Marker created for ${content.type} with id ${content.id}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to create marker for ${content.type}:`, error);
    throw error;
  }
};

const updateMarkerFromContent = async (content: ContentSource): Promise<MarkerData> => {
    try {
        const markerPayload = {
            title: content.title,
            latitude: content.location.latitude,
            longitude: content.location.longitude,
            hashtags: content.hashtags || [],
        };
        const response = await apiClient.put(`/markers/by-content/${content.type}/${content.id}`, markerPayload);
        console.log(`Marker updated for ${content.type} with id ${content.id}`);
        return response.data;
    } catch (error) {
        console.error(`Failed to update marker for ${content.type}:`, error);
        throw error;
    }
};


const deleteMarkerForContent = async (contentType: string, contentId: string): Promise<void> => {
  try {
    await apiClient.delete(`/markers/by-content/${contentType}/${contentId}`);
    console.log(`Marker deleted for ${contentType} with id ${contentId}`);
  } catch (error) {
    console.error(`Failed to delete marker for ${contentType}:`, error);
    throw error;
  }
};

const addPhotoToMarker = async (markerId: string, file: File): Promise<MarkerData> => {
  try {
    const formData = new FormData();
    // 'image' — это имя поля, которое ожидает наш бэкенд (multer)
    formData.append('image', file);

    const response = await apiClient.post(`/markers/${markerId}/photos`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data; // Бэкенд вернет обновленную метку
  } catch (error) {
    console.error(`Ошибка при загрузке фото для метки ${markerId}:`, error);
    throw error;
  }
};

export const markerService = {
  getAllMarkers,
  createMarkerFromContent,
  updateMarkerFromContent,
  deleteMarkerForContent,
  addPhotoToMarker,
};