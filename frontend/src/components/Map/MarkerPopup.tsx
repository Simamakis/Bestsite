import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CustomPopupStyles, // Импортируем CustomPopupStyles
  PopupContainer,
  CloseButton,
  PopupContent,
  PopupHeader,
  PhotoBlock,
  Photo,
  TitleRatingBlock,
  Title,
  Rating,
  Description,
  MetaInfo,
  Author,
  DateInfo,
  Actions,
  ActionButton,
  Hashtags,
  Hashtag,
  BookmarkButton
} from './Map.styles'; // Импортируем стилизованные компоненты
import { FaStar, FaStarHalfAlt, FaRegStar } from 'react-icons/fa';
import { MarkerData } from '../../types/marker'; // <-- Убедитесь, что импорт такой
import { markerService } from '../../services/markerService'; // <-- Импортируем сервис

// interface MarkerData { // Удаляем это дублирующееся определение
//   id: string;
//   latitude: number;
//   longitude: number;
//   title: string;
//   description: string;
//   address?: string; // Добавляем поле address из DB
//   category: string;
//   subcategory?: string; // Добавляем поле subcategory из DB
//   rating: number;
//   rating_count: number; // Добавляем поле rating_count из DB
//   photo_urls: string[]; // Переименовано с photos для соответствия DB
//   hashtags: string[];
//   is_verified?: boolean; // Добавляем поле is_verified из DB
//   creator_id: string; // Переименовано с author_id для соответствия DB
//   author_name: string; // Это поле остается, так как оно будет приходить из связки с таблицей users
//   created_at: string; // Переименовано с added_at для соответствия DB
//   likes_count: number; // Оставляем, так как нужно для отображения, вероятно, агрегируется
//   comments_count: number; // Оставляем, так как нужно для отображения, вероятно, агрегируется
//   shares_count: number; // Оставляем, так как нужно для отображения, вероятно, агрегируется
//   // is_paid?: boolean; // Удалено, так как его нет в таблице map_markers. Если нужно, обсудим, где его хранить.
// }

interface MarkerPopupProps {
  marker: MarkerData;
  onClose: () => void; // Функция для закрытия попапа
  onHashtagClick?: (hashtag: string) => void; // ADDED: New prop for hashtag clicks
  onMarkerUpdate: (updatedMarker: MarkerData) => void; // <-- Добавляем в интерфейс
}

const StarRating: React.FC<{ rating: number }> = ({ rating }) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '0.95em' }}>
      {[...Array(fullStars)].map((_, i) => (
        <FaStar key={`full-${i}`} color="#f1c40f" />
      ))}
      {hasHalfStar && <FaStarHalfAlt color="#f1c40f" />}
      {[...Array(emptyStars)].map((_, i) => (
        <FaRegStar key={`empty-${i}`} color="#f1c40f" />
      ))}
      <span style={{ marginLeft: '4px', color: '#666' }}>
        ({rating.toFixed(2)})
      </span>
    </div>
  );
};

// MODIFIED: Wrapped MarkerPopup component in React.memo
const MarkerPopup: React.FC<MarkerPopupProps> = React.memo(({ marker, onClose, onHashtagClick, onMarkerUpdate }) => {
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [mainPhotoIdx, setMainPhotoIdx] = useState(0);
  const [isAddPhotoOpen, setIsAddPhotoOpen] = useState(false);
  const [newPhotoFile, setNewPhotoFile] = useState<File | null>(null);

  // Функция для определения, нужно ли показывать кнопку "Читать далее"

  // Преобразуем рейтинг в число, так как он может приходить строкой из БД
  const numericRating = parseFloat(marker.rating as any) || 0; // Добавляем || 0 на случай, если null или NaN

  // ADDED: Memoized handleDescriptionToggle
  const handleDescriptionToggle = useCallback(() => {
    setIsDescriptionExpanded(prev => !prev);
  }, []);

  // ADDED: Memoized renderStars
  const renderStars = useMemo(() => {
    return <StarRating rating={numericRating} />;
  }, [numericRating]);

  const handleLikeClick = () => {
    setIsLiked(prev => !prev);
    // Здесь в будущем будет логика для отправки запроса на API
    // и обновления marker.likes_count
  };

  const handleFavoriteClick = () => {
    setIsFavorite((v) => !v);
    // Здесь можно добавить вызов API для сохранения в избранное
  };

  const openGallery = useCallback((idx: number) => {
    setMainPhotoIdx(idx);
    setIsGalleryOpen(true);
  }, []);

  const closeGallery = useCallback(() => {
    setIsGalleryOpen(false);
  }, []);

  const handleNextPhoto = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!marker.photo_urls || marker.photo_urls.length === 0) return;
    setMainPhotoIdx(prevIdx => (prevIdx + 1) % marker.photo_urls.length);
  }, [marker.photo_urls]);

  const handlePrevPhoto = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!marker.photo_urls || marker.photo_urls.length === 0) return;
    setMainPhotoIdx(prevIdx => (prevIdx - 1 + marker.photo_urls.length) % marker.photo_urls.length);
  }, [marker.photo_urls]);

  useEffect(() => {
    if (!isGalleryOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        handleNextPhoto();
      } else if (e.key === 'ArrowLeft') {
        handlePrevPhoto();
      } else if (e.key === 'Escape') {
        closeGallery();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isGalleryOpen, handleNextPhoto, handlePrevPhoto, closeGallery]);

  const handlePhotoSubmit = async () => {
    if (!newPhotoFile || !marker.id) return;

    try {
      // Вызываем сервис для загрузки файла
      const updatedMarker = await markerService.addPhotoToMarker(marker.id, newPhotoFile);
      
      // Вызываем функцию обратного вызова, чтобы обновить состояние во всем приложении
      onMarkerUpdate(updatedMarker);
      
      // Закрываем модальное окно и сбрасываем состояние
      setIsAddPhotoOpen(false);
      setNewPhotoFile(null);
    } catch (error) {
      console.error("Ошибка на финальном этапе загрузки фото:", error);
      alert("Не удалось загрузить фото. Попробуйте снова."); // Сообщаем об ошибке
    }
  };

  return (
    <CustomPopupStyles className="custom-marker-popup">
      <PopupContainer>
        <CloseButton onClick={onClose}>&times;</CloseButton>
        <PopupContent>
          <PopupHeader>
            <PhotoBlock style={{ position: 'relative' }}>
              <BookmarkButton
                onClick={handleFavoriteClick}
                title={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
                aria-label="Добавить в избранное"
              >
                {isFavorite ? (
                  <svg width="16" height="20" viewBox="0 0 22 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M2 2C2 0.89543 2.89543 0 4 0H18C19.1046 0 20 0.89543 20 2V18C20 18.5523 19.4477 19 19 19C18.7893 19 18.5858 18.9214 18.4393 18.7803L11 13.5858L3.56066 18.7803C3.214 19.127 2.64518 19.127 2.29852 18.7803C2.10536 18.5871 2 18.3247 2 18.0607V2Z"
                      fill="#8e44ad"
                      stroke="#8e44ad"
                      strokeWidth="2"
                    />
                  </svg>
                ) : (
                  <svg width="16" height="20" viewBox="0 0 22 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M2 2C2 0.89543 2.89543 0 4 0H18C19.1046 0 20 0.89543 20 2V18C20 18.5523 19.4477 19 19 19C18.7893 19 18.5858 18.9214 18.4393 18.7803L11 13.5858L3.56066 18.7803C3.214 19.127 2.64518 19.127 2.29852 18.7803C2.10536 18.5871 2 18.3247 2 18.0607V2Z"
                      fill="#fff"
                      stroke="#222"
                      strokeWidth="2"
                    />
                  </svg>
                )}
              </BookmarkButton>

                  <Photo
                src={marker.photo_urls?.[mainPhotoIdx] || 'https://via.placeholder.com/80?text=No+Image'}
                    alt="Фото объекта"
                onClick={() => (marker.photo_urls?.length ?? 0) > 0 && openGallery(mainPhotoIdx)}
                style={{ cursor: (marker.photo_urls?.length ?? 0) > 0 ? 'pointer' : 'default' }}
                    onError={e => {
                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/80?text=No+Image';
                    }}
                  />

              {/* Иконка добавления фото - теперь видна всегда и без фона */}
                  <i
                    className="fas fa-camera"
                    title="Добавить фото"
                    onClick={() => setIsAddPhotoOpen(true)}
                    style={{
                      position: 'absolute',
                  bottom: '8px',
                  right: '8px',
                  color: '#333', // Черный цвет иконки
                  fontSize: '1.4em', // Немного увеличим размер для удобства нажатия
                      cursor: 'pointer',
                      zIndex: 3,
                  transition: 'color 0.2s',
                  // Легкая тень, чтобы иконка была видна на темных фотографиях
                  textShadow: '0px 0px 4px rgba(255, 255, 255, 0.8)',
                }}
                onMouseOver={e => (e.currentTarget.style.color = '#007bff')} // Становится синей при наведении
                onMouseOut={e => (e.currentTarget.style.color = '#333')}   // Возвращается в черный
              />

              {/* NEW PHOTO COUNT INDICATOR */}
              {marker.photo_urls && marker.photo_urls.length > 1 && (
                <div 
                  title="Open gallery"
                          style={{
                    position: 'absolute',
                    bottom: '8px',
                    left: '8px',
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    color: 'white',
                    borderRadius: '12px',
                    padding: '4px 8px',
                    fontSize: '0.8em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: 'pointer',
                    zIndex: 3,
                  }}
                  onClick={() => openGallery(mainPhotoIdx)}
                >
                  <i className="fas fa-images"></i>
                  <span>{marker.photo_urls.length}</span>
                    </div>
                  )}

            </PhotoBlock>
            <TitleRatingBlock>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Title>{marker.title}</Title>
              </div>
              <Rating>
                {renderStars} {/* MODIFIED: Using memoized renderStars */}
                {marker.rating_count > 0 && (
                  <span style={{ fontSize: '0.8em', color: '#666', marginLeft: '4px' }}>
                    ({marker.rating_count} оценок)
                  </span>
                )}
              </Rating>
            </TitleRatingBlock>
          </PopupHeader>

          <Description $isExpanded={isDescriptionExpanded}>
            {marker.description}
          </Description>
          {marker.description && marker.description.length > 120 && (
            <div style={{ textAlign: 'right', margin: 0, padding: 0, lineHeight: 1 }}>
              {!isDescriptionExpanded ? (
                <button
                  onClick={handleDescriptionToggle}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#3498db',
                    cursor: 'pointer',
                    fontSize: '0.8em',
                    margin: 0,
                    padding: 0,
                    lineHeight: 1
                  }}
                >
                  Читать далее
                </button>
              ) : (
                <button
                  onClick={handleDescriptionToggle}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#3498db',
                    cursor: 'pointer',
                    fontSize: '0.8em',
                    margin: 0,
                    padding: 0,
                    lineHeight: 1
                  }}
                >
                  Скрыть
                </button>
              )}
            </div>
          )}

          {marker.address && ( // Отображаем адрес, если он есть
            <MetaInfo>
              <span>Адрес: {marker.address}</span>
            </MetaInfo>
          )}
          {marker.subcategory && ( // Отображаем подкатегорию, если она есть
            <MetaInfo>
              <span>Подкатегория: {marker.subcategory}</span>
            </MetaInfo>
          )}
          {marker.is_verified && ( // Отображаем статус верификации, если есть
            <MetaInfo>
              <span>Верифицировано: Да</span>
            </MetaInfo>
          )}

          <MetaInfo>
            <Author>{marker.author_name}</Author>
            <DateInfo>{marker.created_at}</DateInfo>
          </MetaInfo>
          <Hashtags>
            {marker.hashtags.map((tag: string) => (
              <Hashtag key={tag} onClick={() => onHashtagClick && onHashtagClick(tag)}> {/* MODIFIED: Add onClick */}
                #{tag}
              </Hashtag>
            ))}
          </Hashtags>
          <Actions>
            <ActionButton buttonColor={isLiked ? "#e74c3c" : "#7f8c8d"} onClick={handleLikeClick}>
              <i className="fas fa-heart"></i>
              {isLiked && marker.likes_count > 0 && <span>{marker.likes_count}</span>}
            </ActionButton>
            <ActionButton buttonColor="#2ecc71"> {/* Зеленый для комментариев */}
              <i className="fas fa-comments"></i>
              {marker.comments_count > 0 && <span>{marker.comments_count}</span>} {/* Отображаем комментарии */}
            </ActionButton>
            <ActionButton buttonColor="#f39c12"> {/* Оранжевый для поделиться */}
              <i className="fas fa-share-alt"></i>
              {marker.shares_count > 0 && <span>{marker.shares_count}</span>} {/* Отображаем репосты */}
            </ActionButton>
            <ActionButton buttonColor="#34495e"> {/* Темно-серый для маршрута */}
              <i className="fas fa-route"></i> {/* Новая иконка маршрута */}
            </ActionButton>
            <ActionButton buttonColor="#888" onClick={() => alert('Настройки!')}>
              <i className="fas fa-cog"></i>
            </ActionButton>
          </Actions>
        </PopupContent>
      </PopupContainer>

      {isGalleryOpen && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.85)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={closeGallery}
        >
          {/* Close Button */}
            <button
            aria-label="Close gallery"
              style={{
                position: 'absolute',
              top: '20px',
              right: '30px',
                background: 'none',
                border: 'none',
              fontSize: '2.5em',
              color: '#fff',
              cursor: 'pointer',
              zIndex: 2001
            }}
            onClick={closeGallery}
            >
              &times;
            </button>

          {/* Navigation Buttons */}
          {marker.photo_urls && marker.photo_urls.length > 1 && (
            <>
              <button
                aria-label="Previous image"
                onClick={handlePrevPhoto}
                style={{
                  position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)',
                  background: 'rgba(0,0,0,0.3)', color: 'white', border: 'none',
                  fontSize: '2em', cursor: 'pointer', padding: '10px 15px',
                  borderRadius: '5px', zIndex: 2001
                }}
              >
                &#10094;
              </button>
              <button
                aria-label="Next image"
                onClick={handleNextPhoto}
                style={{
                  position: 'absolute', right: '20px', top: '50%', transform: 'translateY(-50%)',
                  background: 'rgba(0,0,0,0.3)', color: 'white', border: 'none',
                  fontSize: '2em', cursor: 'pointer', padding: '10px 15px',
                  borderRadius: '5px', zIndex: 2001
                }}
              >
                &#10095;
              </button>
            </>
          )}

          {/* Image Container */}
          <div
              style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onClick={e => e.stopPropagation()} // Клик по самому фото не закрывает галерею
          >
            <img
              src={marker.photo_urls?.[mainPhotoIdx]}
              alt={`Фото ${marker.title}`}
                  style={{
                maxWidth: 'calc(100% - 60px)', // Отступ 30px слева и справа
                maxHeight: 'calc(100% - 60px)', // Отступ 30px сверху и снизу
                objectFit: 'contain',
                border: '3px solid white',
                borderRadius: '4px',
                boxShadow: '0 5px 20px rgba(0,0,0,0.4)',
              }}
            />
            </div>
        </div>,
        document.body
      )}
      
      {isAddPhotoOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 3000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          onClick={() => setIsAddPhotoOpen(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 10,
              padding: 24,
              minWidth: 320,
              boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
              position: 'relative'
            }}
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setIsAddPhotoOpen(false)}
              style={{
                position: 'absolute',
                top: 8,
                right: 12,
                background: 'none',
                border: 'none',
                fontSize: '1.5em',
                color: '#888',
                cursor: 'pointer'
              }}
            >
              &times;
            </button>
            <h3 style={{ marginBottom: 12 }}>Добавить фото</h3>
            
            <input
              type="file"
              accept="image/png, image/jpeg, image/webp"
              onChange={e => {
                if (e.target.files && e.target.files.length > 0) {
                  setNewPhotoFile(e.target.files[0]);
                }
              }}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ccc',
                borderRadius: 4,
                marginBottom: 12,
                cursor: 'pointer'
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                onClick={() => setIsAddPhotoOpen(false)}
                style={{
                  padding: '6px 16px',
                  background: '#eee',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer'
                }}
              >
                Отмена
              </button>
              <button
                onClick={handlePhotoSubmit}
                disabled={!newPhotoFile}
                style={{
                  padding: '6px 16px',
                  background: '#8e44ad',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  cursor: newPhotoFile ? 'pointer' : 'not-allowed',
                  opacity: newPhotoFile ? 1 : 0.6,
                }}
              >
                Добавить
              </button>
            </div>
          </div>
        </div>
      )}
    </CustomPopupStyles>
  );
});

export default MarkerPopup;