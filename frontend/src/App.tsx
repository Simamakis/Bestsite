import { BrowserRouter as Router } from 'react-router-dom';
import { LayoutProvider } from './contexts/LayoutContext';
import AppRoutes from './routes';
import ChatWindows from './components/ChatWindows';
import { GlobalMarkerStyles } from './components/Map/Map.styles';
// import Map from './components/Map/Map'; // Удаляем импорт Map из App.tsx
import './App.css';
// import { MarkerData } from './types/marker'; // Этот импорт тоже можно удалить, если MarkerData нигде больше не используется в App.tsx

// Временные компоненты для страниц (позже заменим на реальные)

function App() {
  // УДАЛЯЕМ этот блок, так как initialMarkers больше не используется в App.tsx
  // const initialMarkers: MarkerData[] = [
  //   {
  //     id: '1',
  //     latitude: 55.75,
  //     longitude: 37.61,
  //     title: 'Тестовая метка 1',
  //     description: 'Описание тестовой метки 1',
  //     category: 'attraction',
  //     rating: 4.5,
  //     rating_count: 10,
  //     photo_urls: ['https://via.placeholder.com/150'],
  //     hashtags: ['#тест', '#метка'],
  //     is_verified: true,
  //     creator_id: 'user1',
  //     author_name: 'Пользователь 1',
  //     created_at: '2023-01-01T10:00:00Z',
  //     likes_count: 5,
  //     comments_count: 2,
  //     shares_count: 1,
  //   },
  // ];

  return (
    <Router>
      <LayoutProvider>
        <GlobalMarkerStyles />
        <AppRoutes />
        <ChatWindows />
        {/* Удаляем блок с Map из App.tsx */}
        {/* <div style={{ height: '100vh', width: '100vw' }}>
          <Map center={[55.75, 37.61]} zoom={10} markers={initialMarkers} />
        </div> */}
      </LayoutProvider>
    </Router>
  );
}

export default App;
