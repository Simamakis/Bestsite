import React, { useState, useCallback } from 'react';
import { externalEventsService } from '../../services/externalEventsService';
// Категории событий
const categories = [
  'Авиабилеты', 'Отели', 'Достопримечательности', 'Рестораны', 'Транспорт', 'Экскурсии',
  'Праздник', 'Фестиваль', 'Концерт', 'Спорт', 'Рыболовное соревнование', 'Октоберфест',
  'Парад', 'Театр', 'Ярмарка', 'История/Наследие', 'Для детей', 'Ночная жизнь'
];
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { FaSearch, FaListAlt, FaCalendar } from 'react-icons/fa';
import styled from 'styled-components';

interface LocalEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  category: string;
  participants: number;
  maxCapacity: number;
  source: string;
}

interface SmartEventSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

const SmartEventSearch: React.FC<SmartEventSearchProps> = ({ isOpen, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [events, setEvents] = useState<LocalEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [openSections, setOpenSections] = useState({
    search: true,
    categories: true,
    dates: true,
    results: false
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleClearCategories = () => {
    setSelectedCategories([]);
  };

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim() && !location.trim() && selectedCategories.length === 0) {
      return;
    }

    setIsLoading(true);
    try {
      const searchParams = {
        query: searchQuery,
        location,
        categories: selectedCategories,
        startDate,
        endDate
      };
      
      const results = await externalEventsService.searchEvents(searchParams);
      // Адаптируем ExternalEvent в LocalEvent
      const adaptedEvents: LocalEvent[] = results.map(event => ({
        id: event.id,
        title: event.title,
        description: event.description || '',
        date: event.start_date,
        location: event.location?.address || '',
        category: event.category || '',
        participants: event.attendees_count || 0,
        maxCapacity: (event.attendees_count || 0) + 10, // Примерная оценка
        source: event.source
      }));
      setEvents(adaptedEvents);
      setOpenSections(prev => ({ ...prev, results: true }));
    } catch (error) {
      } finally {
      setIsLoading(false);
    }
  }, [searchQuery, location, selectedCategories, startDate, endDate]);

  const handleAddEvent = (event: LocalEvent) => {
    // Логика добавления события
  };

  const handleAddToBlog = (event: LocalEvent) => {
    // Логика добавления в блог
  };

  const handleEventDetails = (event: LocalEvent) => {
    // Логика перехода к деталям
  };

  if (!isOpen) return null;

  return (
    <Wrapper>
      <Header>
        <HeaderTitle>Умный поиск событий</HeaderTitle>
        <CloseButton onClick={onClose}>
          <X size={20} />
        </CloseButton>
      </Header>
      
      <AccordionBox>
        <AccordionSection
          active={openSections.search}
          onClick={() => toggleSection('search')}
        >
          <IconBox active={openSections.search}>
            <FaSearch />
          </IconBox>
          <SectionTitle>Поиск событий</SectionTitle>
          <CheckCircle completed={false} />
          <Chevron>
            {openSections.search ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Chevron>
        </AccordionSection>
        
        {openSections.search && (
          <SectionContent>
            <Input
               type="text"
              placeholder="Поиск событий..."
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Input
                 type="text"
              placeholder="Местоположение..."
                 value={location}
                 onChange={(e) => setLocation(e.target.value)}
            />
            <Button onClick={handleSearch} disabled={isLoading}>
              {isLoading ? 'Поиск...' : 'Найти события'}
            </Button>
            
            <PopularSearches>
              <PopularTitle>Популярные поиски:</PopularTitle>
              <PopularGrid>
                <PopularButton onClick={() => setSearchQuery('Концерты')}>Концерты</PopularButton>
                <PopularButton onClick={() => setSearchQuery('Выставки')}>Выставки</PopularButton>
                <PopularButton onClick={() => setSearchQuery('Фестивали')}>Фестивали</PopularButton>
                <PopularButton onClick={() => setSearchQuery('Спорт')}>Спорт</PopularButton>
              </PopularGrid>
            </PopularSearches>
          </SectionContent>
        )}

        <AccordionSection
          active={openSections.categories}
          onClick={() => toggleSection('categories')}
        >
          <IconBox active={openSections.categories}>
            <FaListAlt />
          </IconBox>
          <SectionTitle>Категории событий</SectionTitle>
          <CheckCircle completed={false} />
          <Chevron>
            {openSections.categories ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Chevron>
        </AccordionSection>
          
        {openSections.categories && (
          <SectionContent>
            <CategorySelect
              multiple
              value={selectedCategories}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value);
                setSelectedCategories(values);
              }}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                 </option>
               ))}
            </CategorySelect>
            
            {selectedCategories.length > 0 && (
              <ClearButton onClick={handleClearCategories}>
                Очистить выбор
              </ClearButton>
            )}
          </SectionContent>
        )}

        <AccordionSection
          active={openSections.dates}
          onClick={() => toggleSection('dates')}
        >
          <IconBox active={openSections.dates}>
            <FaCalendar />
          </IconBox>
          <SectionTitle>Временные рамки</SectionTitle>
          <CheckCircle completed={false} />
          <Chevron>
            {openSections.dates ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Chevron>
        </AccordionSection>
          
        {openSections.dates && (
          <SectionContent>
            <DateInputs>
              <DateInput
                 type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                 placeholder="Дата начала"
               />
              <DateInput
                 type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                 placeholder="Дата окончания"
               />
            </DateInputs>
          </SectionContent>
        )}

        {events.length > 0 && (
          <>
            <AccordionSection
              active={openSections.results}
              onClick={() => toggleSection('results')}
            >
              <IconBox active={openSections.results}>
                <FaListAlt />
              </IconBox>
              <SectionTitle>Результаты поиска ({events.length})</SectionTitle>
              <CheckCircle completed={false} />
              <Chevron>
                {openSections.results ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </Chevron>
            </AccordionSection>
            
            {openSections.results && (
              <SectionContent>
                <SearchResults>
                  {events.map((event) => (
                    <EventCard key={event.id}>
                      <EventTitle>{event.title}</EventTitle>
                      <EventDetails>
                        <DetailItem>📅 {event.date}</DetailItem>
                        <DetailItem>📍 {event.location}</DetailItem>
                        <DetailItem>👥 {event.participants}/{event.maxCapacity}</DetailItem>
                      </EventDetails>
                      <EventActions>
                        <ActionButton onClick={() => handleAddEvent(event)}>
                      Выбрать
                        </ActionButton>
                        <ActionButton onClick={() => handleEventDetails(event)}>
                         Подробнее
                        </ActionButton>
                        <ActionButton onClick={() => handleAddToBlog(event)}>
                          В блог
                        </ActionButton>
                      </EventActions>
                    </EventCard>
                  ))}
                </SearchResults>
              </SectionContent>
            )}
          </>
        )}
      </AccordionBox>

      <Footer>
        <Button onClick={handleSearch} disabled={isLoading}>
          {isLoading ? 'Поиск...' : 'Найти события'}
        </Button>
        <Button onClick={() => {}}>
          В блог
        </Button>
      </Footer>
    </Wrapper>
  );
};

// Styled Components
const Wrapper = styled.div`
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 4px 24px 0 rgba(0,0,0,0.10);
  border: 2px solid #bcbcbc;
  width: 100%;
  height: 100%;
  padding: 0;
  display: flex;
  flex-direction: column;
  font-size: 15px;
  overflow: hidden;
`;

const Header = styled.div`
  background: #dadada;
  color: #222;
  font-size: 1.08em;
  font-weight: bold;
  padding: 12px 0;
  border-top-left-radius: 16px;
  border-top-right-radius: 16px;
  letter-spacing: 0.01em;
  text-align: center;
  position: relative;
`;

const HeaderTitle = styled.div`
  font-size: 1.08em;
  font-weight: bold;
  color: #222;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 50%;
  right: 20px;
  transform: translateY(-50%);
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #666;
  
  &:hover {
    color: #333;
  }
`;

const AccordionBox = styled.div`
  background: #fff;
  border-radius: 16px;
  box-shadow: none;
  overflow: hidden;
  border: none;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const AccordionSection = styled.div<{ active?: boolean }>`
  background: ${({ active }) => (active ? '#f4f4f4' : '#fff')};
  color: #222;
  display: flex;
  align-items: center;
  padding: 0;
  border-bottom: 1.5px solid #bcbcbc;
  transition: background 0.2s;
  cursor: pointer;
  position: relative;
`;

const IconBox = styled.div<{ active?: boolean }>`
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #888;
  font-size: 1.1em;
`;

const SectionTitle = styled.div`
  flex: 1;
  font-weight: 600;
  font-size: 0.98em;
  padding: 0 0 0 2px;
`;

const CheckCircle = styled.span<{ completed: boolean }>`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid ${({ completed }) => (completed ? '#7bc043' : '#bbb')};
  background: ${({ completed }) => (completed ? '#7bc043' : 'transparent')};
  display: inline-block;
  margin-left: 6px;
  transition: background 0.2s, border 0.2s;
  position: relative;
  &::after {
    content: '';
    display: ${({ completed }) => (completed ? 'block' : 'none')};
    position: absolute;
    left: 3px; top: 1px;
    width: 4px; height: 8px;
    border: solid #fff;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
`;

const Chevron = styled.div`
  padding: 0 10px;
  color: #888;
  font-size: 1em;
  cursor: pointer;
`;

const SectionContent = styled.div`
  background: #fff;
  color: #222;
  padding: 8px 12px 8px 44px;
  font-size: 0.95em;
  border-bottom: 1.5px solid #bcbcbc;
  animation: fadeIn 0.2s;
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(-8px);}
    to { opacity: 1; transform: none;}
  }
`;

const Input = styled.input`
  width: 100%;
  padding: 5px 8px;
  border-radius: 8px;
  font-size: 13px;
  background: #e3e3e3;
  color: #222;
  border: none;
  margin-bottom: 6px;
  
  &:focus {
    outline: none;
    border: 1px solid #3498db;
    box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
  }
`;

const CategorySelect = styled.select`
  width: 100%;
  padding: 5px 8px;
  border-radius: 8px;
  font-size: 13px;
  background: #e3e3e3;
  color: #222;
  border: none;
  margin-bottom: 6px;
  min-height: 120px;
  
  &:focus {
    outline: none;
    border: 1px solid #3498db;
    box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
  }
`;

const ClearButton = styled.button`
  background: #fff !important;
  color: #222 !important;
  border: 1.5px solid #bcbcbc;
  border-radius: 8px;
  padding: 7px 16px;
  font-weight: bold;
  font-size: 0.98em;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
  
  &:hover {
    background: #f4f4f4;
    border-color: #888;
    color: #222;
  }
`;

const DateInputs = styled.div`
  display: flex;
  gap: 10px;
`;

const DateInput = styled.input`
  flex: 1;
  padding: 5px 8px;
  border-radius: 8px;
  font-size: 13px;
  background: #e3e3e3;
  color: #222;
  border: none;

  &:focus {
    outline: none;
    border: 1px solid #3498db;
    box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
  }
`;

const PopularSearches = styled.div`
  margin-top: 15px;
`;

const PopularTitle = styled.div`
  font-size: 0.9em;
  color: #666;
  margin-bottom: 8px;
  font-weight: 600;
`;

const PopularGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
`;

const PopularButton = styled.button`
  background: #fff !important;
  color: #222 !important;
  border: 1.5px solid #bcbcbc;
  border-radius: 8px;
  padding: 7px 12px;
  font-weight: bold;
  font-size: 0.98em;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
  
  &:hover {
    background: #f4f4f4;
    border-color: #888;
    color: #222;
  }
`;

const SearchResults = styled.div`
  display: flex;
  flex-direction: column;
  gap: 15px;
`;

const EventCard = styled.div`
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 15px;
  background: #fafafa;
`;

const EventTitle = styled.h4`
  margin: 0 0 10px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
`;

const EventDetails = styled.div`
  margin-bottom: 15px;
`;

const DetailItem = styled.div`
  font-size: 14px;
  color: #666;
  margin-bottom: 5px;
`;

const EventActions = styled.div`
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
`;

const ActionButton = styled.button`
  background: #fff !important;
  color: #222 !important;
  border: 1.5px solid #bcbcbc;
  border-radius: 8px;
  padding: 7px 16px;
  font-weight: bold;
  font-size: 0.98em;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
  
  &:hover {
    background: #f4f4f4;
    border-color: #888;
    color: #222;
  }
`;

const Footer = styled.div`
  background: #dadada;
  color: #222;
  font-weight: bold;
  padding: 12px 0;
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
`;

const Button = styled.button`
  background: #fff !important;
  color: #222 !important;
  border: 1.5px solid #bcbcbc;
  border-radius: 8px;
  padding: 7px 16px;
  font-weight: bold;
  font-size: 0.98em;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
  
  &:hover {
    background: #f4f4f4;
    border-color: #888;
    color: #222;
  }
  
  &:disabled {
    opacity: 1;
    cursor: not-allowed;
    background: #fff !important;
    color: #222 !important;
    border: 1.5px solid #bcbcbc;
  }
`;

export { SmartEventSearch };
