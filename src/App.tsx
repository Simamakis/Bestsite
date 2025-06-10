import { BrowserRouter as Router } from 'react-router-dom';
import { LayoutProvider } from './contexts/LayoutContext';
import AppRoutes from './routes';
import ChatWindows from './components/ChatWindows';
import './App.css';

// Временные компоненты для страниц (позже заменим на реальные)

function App() {
  return (
    <Router>
      <LayoutProvider>
        <AppRoutes />
        <ChatWindows />
      </LayoutProvider>
    </Router>
  );
}

export default App;
