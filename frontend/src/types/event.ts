export interface EventParticipant {
  organizer: string;
  members: string[];
  maxCapacity: number;
  joinRequests: string[];
}

export interface EventIntegrations {
  routeId: string | null;
  chatRoomId: string | null;
  mapMarkerId: string | null;
  blogId: string | null;
}

export interface EventMetadata {
  budget: number;
  difficulty: string;
  tags: string[];
}

export interface EventLocation {
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
}

export interface EventType {
  id: string;
  title: string;
  description: string;
  dateRange: {
    start: string;
    end: string;
  };
  location: EventLocation;
  status: 'active' | 'cancelled' | 'pending' | 'planning' | 'completed' | 'archived';
  isFavorite?: boolean;
  participants: EventParticipant;
  category?: string;
  tags?: string[];
  integrations: EventIntegrations;
  metadata: EventMetadata;
  preparationProgress: number;
  hasRecentActivity: boolean;
  createdAt: string;
}

export interface Participants {
  organizer: string;
  members: string[];
  maxCapacity: number;
  joinRequests: string[];
}

export interface EventData {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  location: string;
  category: string;
  event_type: string;
  is_public: boolean;
  creator_id: string;
  hashtags: string[];
  is_user_modified: boolean;
  used_in_blogs: boolean;
  created_at: string;
  updated_at: string;
}