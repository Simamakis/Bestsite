import styled from 'styled-components';

// Определяем стили для оберток Leaflet попапа, используя класс custom-marker-popup
export const CustomPopupStyles = styled.div`
  // Этот компонент не будет рендериться, он только для определения глобальных/областных стилей
  // Применяем эти стили к попапу, используя его класс
  &.custom-marker-popup {
    .leaflet-popup-content-wrapper {
      padding: 0 !important; /* Убираем стандартный отступ Leaflet */
      border-radius: 8px; /* Применяем скругление к обертке */
      background: #fff; /* Белый фон */
      box-shadow: 0 3px 14px rgba(0,0,0,0.4);
      pointer-events: auto; /* Позволяем взаимодействовать с содержимым */
      width: 240px; /* Жестко задаем ширину обертки (примерно A4) */
      max-height: none !important;
      overflow: visible !important;
    }

    .leaflet-popup-content {
      margin: 0 !important; /* Убираем внутренний отступ */
      padding: 16px !important; /* Добавляем внутренние отступы для контента внутри попапа */
      width: 100% !important; /* Контент занимает всю доступную ширину обертки */
      display: flex !important; /* Используем flexbox для вертикального расположения содержимого */
      flex-direction: column !important;
      max-height: 300px !important; /* Задаем максимальную высоту (можно будет настроить) */
      overflow-y: auto !important; /* Включаем прокрутку по вертикали */
      box-sizing: border-box; /* Учитываем padding и border в размере */
    }

    /* Убираем стили с самого внешнего .leaflet-popup, если они там были применены */
    &.leaflet-popup {
      max-height: none !important;
      overflow-y: visible !important;
      overflow-x: hidden !important;
    }
  }
`;


export const PopupContainer = styled.div`
  /* Стили для самого корневого элемента нашего React компонента */
  width: 100%; /* Занимает всю ширину родительского .leaflet-popup-content */
  height: auto; /* Высота по содержимому */
  display: flex; /* Flexbox для внутреннего содержимого */
  flex-direction: column; /* Элементы внутри выстраиваются вертикально */
  /* Убираем фон, скругление и позиционирование кнопки отсюда, переносим на обертку */
  background-color: transparent; // Фон будет на обертке
  border-radius: 0; // Скругление будет на обертке
  position: static; // Позиционирование кнопки будет на обертке
  padding: 0; // Убираем padding отсюда, он будет на .leaflet-popup-content
  box-sizing: border-box; /* Учитываем padding в размере */
  /* Убираем ограничение высоты и прокрутку отсюда */
  max-height: none !important;
  overflow-y: visible !important;
`;

export const CloseButton = styled.button`
  position: absolute; // Позиционируем относительно .leaflet-popup-content-wrapper
  top: 8px;
  right: 8px;
  background: none;
  border: none;
  font-size: 1.5em;
  color: #333;
  cursor: pointer;
  z-index: 10; // Чтобы был поверх контента
`;

export const PopupContent = styled.div`
  /* Эти стили теперь менее критичны, так как flexbox и overflow управляются родительским .leaflet-popup-content */
  padding: 0;
  overflow-y: visible;
  display: flex;
  flex-direction: column;
  gap: 12px; // Отступ между секциями
  /* Добавляем overflow-wrap, чтобы длинные слова не выходили за границы */
  overflow-wrap: break-word;
`;

export const PopupHeader = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  /* Убедимся, что содержимое хедера не вызывает горизонтального переполнения */
  overflow-wrap: break-word;
`;

export const PhotoBlock = styled.div`
  flex-shrink: 0; // Фото не должно сжиматься
`;

export const Photo = styled.img`
  width: 80px; // Размер миниатюры фото
  height: 80px;
  object-fit: cover; // Обрезка фото, чтобы оно поместилось в квадрат
  border-radius: 4px;
  cursor: pointer;
`;

export const TitleRatingBlock = styled.div`
  flex-grow: 1; // Занимает все доступное пространство
  word-break: break-word; /* Добавляем перенос слов для длинных заголовков */
`;

export const Title = styled.h3`
  margin: 0 0 4px 0;
  font-size: 1.1em;
  font-weight: bold;\n  line-height: 1.3;\n  word-break: break-word; /* Добавляем перенос слов */\n`;

export const Rating = styled.div`
  font-size: 0.9em;
  color: #f1c40f; // Цвет звезд (пример)
  span {\n    color: #333; // Цвет среднего числа\n  }
`;

export const Description = styled.div`
  font-size: 0.9em;\n  line-height: 1.4;\n  color: #555;\n  word-break: break-word; /* Добавляем перенос слов */
`;

export const MetaInfo = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 0.8em;
  color: #777;
  /* Убедимся, что мета-информация не вызывает горизонтального переполнения */\n  overflow-wrap: break-word;
`;

export const Author = styled.span`
  font-weight: bold;\n  word-break: break-word; /* Добавляем перенос слов */
`;

export const DateInfo = styled.span`
  word-break: break-word; /* Добавляем перенос слов */
`;

export const Actions = styled.div`
  display: flex;
  justify-content: space-around;
  gap: 8px;
  flex-wrap: wrap; /* Позволяем кнопкам переноситься, если не помещаются */
  /* Убедимся, что кнопки действий не вызывают горизонтального переполнения */
  overflow-wrap: break-word;
`;

export const ActionButton = styled.button`
  background: none;
  border: none;
  font-size: 0.8em;
  color: #3498db; // Примерный цвет кнопок действий
  cursor: pointer;
  display: flex;
  align-items: center;\n  gap: 4px;\n  padding: 4px 8px;\n  border-radius: 4px;\n  transition: background-color 0.2s ease;\n  /* Убедимся, что текст внутри кнопки переносится */\n  word-break: break-word;\n\n  &:hover {\n    background-color: #f0f0f0;\n  }
`;

export const Hashtags = styled.div`
  display: flex;
  flex-wrap: wrap;\n  gap: 6px;\n  /* Убедимся, что хэштеги не вызывают горизонтального переполнения */\n  overflow-wrap: break-word;\n`;

export const Hashtag = styled.span`
  font-size: 0.8em;
  background-color: #ecf0f1; // Цвет фона хэштега (пример)
  color: #555;
  padding: 3px 8px;
  border-radius: 12px;
  word-break: break-word; /* Добавляем перенос слов */
`; 