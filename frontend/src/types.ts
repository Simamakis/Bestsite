export type ContentSource = {
  id: string;
  type: 'attraction' | 'restaurant' | 'hotel' | 'nature' | 'culture' | 'entertainment' | 'transport' | 'service' | 'other' | 'event' | 'blog' | 'route' | 'chat';
  location: { latitude: number; longitude: number };
  creatorId: string;
  title: string;
  description: string;
  // Добавьте другие поля, которые реально используются в вашем коде
  // Например:
  // latitude?: number;
  // longitude?: number;
};
