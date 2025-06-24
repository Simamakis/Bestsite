import { Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import Profile from './pages/Profile';
import MapPage from './pages/Map';
import Planner from './pages/Planner';
import Chat from './components/Chat';

// Временный компонент для страниц в разработке
const TempPage: React.FC<{ title: string }> = ({ title }) => (
  <div className="h-full flex items-center justify-center">
    <div className="text-center">
      <h1 className="text-2xl font-bold text-primary mb-4">{title}</h1>
      <p className="text-gray-600">Страница в разработке...</p>
    </div>
  </div>
);

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="profile" element={<Profile />} />
        <Route path="map" element={<MapPage />} />
        <Route path="planner" element={<Planner />} />
        <Route path="feed" element={<TempPage title="Лента" />} />
        <Route path="chat" element={<Chat />} />
        <Route path="blogs" element={<TempPage title="Блоги" />} />
        <Route path="calendar" element={<TempPage title="Календарь" />} />
        <Route path="pro" element={<TempPage title="PRO" />} />
        <Route path="partners" element={<TempPage title="Партнёры" />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes; 