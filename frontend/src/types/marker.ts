import { MarkerVisibility } from '../database/entities/Marker.entity';

export interface MarkerData {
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
  creator_id?: string;
  author_name: string;
  created_at: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  visibility?: MarkerVisibility;
  marker_type?: 'standard' | 'commercial' | 'promoted';
  // Добавляем visibility, если вы планируете сохранять его в базе данных для метки
  // visibility?: 'public' | 'private' | 'friends';
} 