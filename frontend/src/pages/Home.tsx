import React, { useEffect } from 'react';
import { useSideContent } from '../contexts/SideContentContext';

const Home: React.FC = () => {
  const { setContent, setTitle } = useSideContent();

  useEffect(() => {
    setTitle('Популярные места');
    setContent(
      <div className="space-y-4">
        <div className="bg-light-gray rounded-lg p-4">
          <h3 className="text-lg font-semibold text-primary mb-2">Эйфелева башня</h3>
          <p className="text-sm text-gray-600">Самая популярная достопримечательность этой недели</p>
          <div className="mt-2 text-sm text-accent-teal">4.9 ★ (1,234 отзыва)</div>
        </div>
        
        <div className="bg-light-gray rounded-lg p-4">
          <h3 className="text-lg font-semibold text-primary mb-2">Колизей</h3>
          <p className="text-sm text-gray-600">Историческая достопримечательность в Риме</p>
          <div className="mt-2 text-sm text-accent-teal">4.8 ★ (2,341 отзыва)</div>
        </div>

        <div className="bg-light-gray rounded-lg p-4">
          <h3 className="text-lg font-semibold text-primary mb-2">Тадж-Махал</h3>
          <p className="text-sm text-gray-600">Символ вечной любви в Индии</p>
          <div className="mt-2 text-sm text-accent-teal">4.9 ★ (3,456 отзыва)</div>
        </div>
      </div>
    );

    // Очистка при размонтировании компонента
    return () => {
      setContent(null);
      setTitle('Дополнительно');
    };
  }, [setContent, setTitle]);

  return (
    <div className="space-y-6">
      <div className="content-block">
        <h1 className="text-3xl mb-4">Добро пожаловать в Horizon Explorer</h1>
        <p className="text-lg text-gray-600">
          Откройте для себя удивительные места и спланируйте свое следующее приключение
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="content-block">
          <h2 className="text-xl mb-3">Последние обновления</h2>
          <div className="space-y-3">
            <p>• Добавлены новые маршруты в Европе</p>
            <p>• Улучшена система поиска</p>
            <p>• Обновлены карты достопримечательностей</p>
          </div>
        </div>

        <div className="content-block">
          <h2 className="text-xl mb-3">Статистика</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="stat-card">
              <div className="text-3xl font-bold text-accent-teal">1,234</div>
              <div className="text-sm text-gray-600">Мест</div>
            </div>
            <div className="stat-card">
              <div className="text-3xl font-bold text-accent-blue">5,678</div>
              <div className="text-sm text-gray-600">Пользователей</div>
            </div>
            <div className="stat-card">
              <div className="text-3xl font-bold text-accent-green">890</div>
              <div className="text-sm text-gray-600">Маршрутов</div>
            </div>
            <div className="stat-card">
              <div className="text-3xl font-bold text-primary">4.8</div>
              <div className="text-sm text-gray-600">Рейтинг</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home; 