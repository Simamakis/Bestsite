export interface MarkerData { // Добавляем 'export'
    id: string;
    latitude: number;
    longitude: number;
    title: string;
    description: string;
    address?: string;
    category: string;
    subcategory?: string;
    rating: number;
    rating_count: number;
    photo_urls: string[];
    hashtags: string[];
    is_verified?: boolean;
    creator_id: string;
    author_name: string;
    created_at: string;
    likes_count: number;
    comments_count: number;
    shares_count: number;
    // visibility?: 'public' | 'private' | 'friends'; // Если планируете использовать в интерфейсе
  }