import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { FaPlus } from 'react-icons/fa';
import { MarkerData } from '../../types/marker';

// Стили для компонентов
const AddButton = styled.button<{ $isAddingMode: boolean }>`
  position: absolute;
  top: 20px;
  right: 20px;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background-color: ${props => props.$isAddingMode ? '#e67e22' : '#3498db'};
  color: white;
  border: none;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  transition: all 0.3s ease;
  z-index: 1000;

  &:hover {
    background-color: ${props => props.$isAddingMode ? '#d35400' : '#2980b9'};
    transform: scale(1.1);
  }
`;

const Modal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
`;

const Label = styled.label`
  font-weight: bold;
  color: #333;
`;

const Input = styled.input`
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 12px;
`;

const TextArea = styled.textarea`
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  min-height: 80px;
  resize: vertical;
`;

const Select = styled.select`
  padding: 6x 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 142x;
`;

const ButtonGroup = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 12px;
`;

const Button = styled.button<{ variant?: 'primary' | 'secondary' }>`
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  background-color: ${props => props.variant === 'primary' ? '#3498db' : '#e74c3c'};
  color: white;

  &:hover {
    background-color: ${props => props.variant === 'primary' ? '#2980b9' : '#c0392b'};
  }
`;

interface AddMarkerButtonProps {
  onAddMarker: (markerData: MarkerData) => void;
  setIsAddingMarkerMode: React.Dispatch<React.SetStateAction<boolean>>;
  coordsForNewMarker: [number, number] | null;
  setCoordsForNewMarker: React.Dispatch<React.SetStateAction<[number, number] | null>>;
  isAddingMarkerMode: boolean;
  onCancelAddMarker: () => void;
  setMapMessage: React.Dispatch<React.SetStateAction<string | null>>;
}

const AddMarkerButton: React.FC<AddMarkerButtonProps> = ({
  onAddMarker,
  setIsAddingMarkerMode,
  coordsForNewMarker,
  setCoordsForNewMarker,
  isAddingMarkerMode,
  onCancelAddMarker,
  setMapMessage
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'attraction',
    subcategory: '',
    address: '',
    photo_urls_input: '',
    hashtags_input: '',
    visibility: 'public',
    latitude: 0,
    longitude: 0,
  });

  // Открываем модалку, когда выбраны координаты на карте
  useEffect(() => {
    if (coordsForNewMarker) {
      setFormData(prev => ({
        ...prev,
        latitude: coordsForNewMarker[0],
        longitude: coordsForNewMarker[1],
      }));
      setIsModalOpen(true);
    }
  }, [coordsForNewMarker]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newMarkerData: MarkerData = {
      id: Math.random().toString(36).substring(2, 15),
      latitude: formData.latitude,
      longitude: formData.longitude,
      title: formData.title,
      description: formData.description,
      category: formData.category,
      subcategory: formData.subcategory,
      address: formData.address,
      rating: 0,
      rating_count: 0,
      photo_urls: formData.photo_urls_input ? formData.photo_urls_input.split(',').map(url => url.trim()) : [],
      hashtags: formData.hashtags_input ? formData.hashtags_input.split(',').map(tag => tag.trim()) : [],
      is_verified: false,
      creator_id: 'test_creator_id',
      author_name: 'Тестовый Автор',
      created_at: new Date().toISOString(),
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
    };
    onAddMarker(newMarkerData);
    setIsModalOpen(false);
    setFormData({
      title: '',
      description: '',
      category: 'attraction',
      subcategory: '',
      address: '',
      photo_urls_input: '',
      hashtags_input: '',
      visibility: 'public',
      latitude: 0,
      longitude: 0,
    });
    setCoordsForNewMarker(null);
    setMapMessage(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Клик по "+"
  const handleAddButtonClick = () => {
    setIsAddingMarkerMode(true);
    setMapMessage('Нажмите на карту, чтобы выбрать место для метки.');
  };

  // Отмена добавления
  const handleCancelModal = () => {
    setIsModalOpen(false);
    setFormData({
      title: '',
      description: '',
      category: 'attraction',
      subcategory: '',
      address: '',
      photo_urls_input: '',
      hashtags_input: '',
      visibility: 'public',
      latitude: 0,
      longitude: 0,
    });
    onCancelAddMarker();
    setCoordsForNewMarker(null);
    setMapMessage(null);
  };


  return (
    <>
      <AddButton onClick={handleAddButtonClick} $isAddingMode={isAddingMarkerMode}>
        <FaPlus />
      </AddButton>

      {isModalOpen && (
        <Modal onClick={handleCancelModal}>
          <ModalContent onClick={e => e.stopPropagation()}>
            <h2>Добавить новую метку</h2>
            <Form onSubmit={handleSubmit}>
              <FormGroup>
                <Label htmlFor="latitude">Широта</Label>
                <Input
                  type="text"
                  id="latitude"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  readOnly
                />
              </FormGroup>
              <FormGroup>
                <Label htmlFor="longitude">Долгота</Label>
                <Input
                  type="text"
                  id="longitude"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleChange}
                  readOnly
                />
              </FormGroup>
              <FormGroup>
                <Label htmlFor="title">Название</Label>
                <Input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="description">Описание</Label>
                <TextArea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="category">Категория</Label>
                <Select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="attraction">Достопримечательность</option>
                  <option value="restaurant">Ресторан</option>
                  <option value="hotel">Отель</option>
                  <option value="nature">Природа</option>
                  <option value="culture">Культура</option>
                  <option value="entertainment">Развлечения</option>
                  <option value="transport">Транспорт</option>
                  <option value="service">Сервис</option>
                  <option value="other">Другое</option>
                </Select>
              </FormGroup>

              <FormGroup>
                <Label htmlFor="subcategory">Подкатегория</Label>
                <Input
                  type="text"
                  id="subcategory"
                  name="subcategory"
                  value={formData.subcategory}
                  onChange={handleChange}
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="address">Адрес</Label>
                <Input
                  type="text"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="photo_urls_input">URL фотографий (через запятую)</Label>
                <Input
                  type="text"
                  id="photo_urls_input"
                  name="photo_urls_input"
                  value={formData.photo_urls_input}
                  onChange={handleChange}
                  placeholder="http://example.com/pic1.jpg, http://example.com/pic2.jpg"
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="hashtags_input">Хэштеги (через запятую)</Label>
                <Input
                  type="text"
                  id="hashtags_input"
                  name="hashtags_input"
                  value={formData.hashtags_input}
                  onChange={handleChange}
                  placeholder="природа, город, история"
                />
              </FormGroup>

              <FormGroup>
                <Label htmlFor="visibility">Видимость</Label>
                <Select
                  id="visibility"
                  name="visibility"
                  value={formData.visibility}
                  onChange={handleChange}
                  required
                >
                  <option value="public">Публичная</option>
                  <option value="private">Приватная</option>
                  <option value="friends">Только для друзей</option>
                </Select>
              </FormGroup>

              <ButtonGroup>
                <Button type="button" variant="secondary" onClick={handleCancelModal}>
                  Отмена
                </Button>
                <Button type="submit" variant="primary">
                  Добавить
                </Button>
              </ButtonGroup>
            </Form>
          </ModalContent>
        </Modal>
      )}
    </>
  );
};

export default AddMarkerButton; 