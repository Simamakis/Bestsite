import React from 'react';
import '../../styles/popup.css';

interface MarkerData {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  category: string;
  photos: string[];
  rating: number;
  description: string;
  author_id: string;
  author_name: string;
  added_at: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  hashtags: string[];
  is_paid?: boolean;
}

interface MarkerPopupProps {
  marker: MarkerData;
  onClose: () => void; // Функция для закрытия попапа
}

const MarkerPopup: React.FC<MarkerPopupProps> = ({ marker, onClose }) => {
  // Пока отображаем только основные поля
  return (
    <div className="popup-container">
      <button className="close-button" onClick={onClose}>&times;</button>
      <div className="popup-content">
        <div className="popup-header">
          {/* Мини фото */} {/* Фото и Название/Рейтинг блок */}
          <div className="photo-block">
            {marker.photos && marker.photos.length > 0 && (
              <img className="photo" src={marker.photos[0]} alt="Фото объекта" />
            )}
          </div>
          <div className="title-rating-block">
            <h3 className="title">{marker.title}</h3>
            {/* Звезды рейтинга */} {/* Среднее число */}
            <div className="rating">
              {/* Тут будут звезды */} ({marker.rating ? marker.rating.toFixed(1) : 'N/A'})
            </div>
          </div>
        </div>

        {/* Краткое/Полное описание */} {/* Read More logic */}
        <div className="description">
          {marker.description}
        </div>

        {/* Автор и Дата */} {/* Уровень автора потом */}
        <div className="meta-info">
          <span className="author">{marker.author_name}</span>
          <span className="date-info">{marker.added_at}</span>
        </div>

        {/* Кнопки действий */} {/* Лайк, Поделиться, Обсудить, Маршрут */}
        <div className="actions">
          <button className="action-button like">
            <i className="fas fa-heart"></i>
          </button>
          <button className="action-button sound">
            <i className="fas fa-comments"></i>
          </button>
          <button className="action-button share">
            <i className="fas fa-share-alt"></i>
          </button>
          <button className="action-button route">
            <i className="fas fa-map-marker-alt"></i>
          </button>
        </div>

        {/* Хэштеги */} {/* Снизу */} 
        <div className="hashtags">
          {marker.hashtags.map(tag => <span key={tag} className="hashtag">#{tag}</span>)}
        </div>
      </div>
    </div>
  );
};

export default MarkerPopup;