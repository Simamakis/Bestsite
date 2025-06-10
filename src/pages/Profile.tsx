import React from 'react';

const Profile: React.FC = () => {
  return (
    <div className="space-y-8">
      {/* Профиль */}
      <div className="profile-header" 
        style={{backgroundImage: 'url("https://via.placeholder.com/1200x250/2B3D4D/FFFFFF?text=Cover+Photo")'}}>
        <div className="profile-avatar" 
          style={{backgroundImage: 'url("https://via.placeholder.com/150/FF9F1C/FFFFFF?text=AP")'}}></div>
      </div>

      {/* Информация пользователя */}
      <div className="text-center">
        <h1 className="text-4xl font-montserrat font-bold text-primary mb-2">Анна Петрова</h1>
        <p className="text-medium-gray text-lg mb-6">Покорительница горных вершин | В поисках неизведанных троп...</p>
        <div className="flex justify-center gap-4">
          <button className="btn-primary">
            <i className="fas fa-edit mr-2"></i>
            Редактировать Профиль
          </button>
          <button className="btn-secondary">
            <i className="fas fa-cog mr-2"></i>
            Настройки Приватности
          </button>
        </div>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card">
          <i className="fas fa-globe-asia text-3xl text-accent-teal mb-3"></i>
          <span className="text-3xl font-bold text-primary">27</span>
          <span className="text-medium-gray">Посещено стран</span>
        </div>
        <div className="stat-card">
          <i className="fas fa-map-marker-alt text-3xl text-accent-teal mb-3"></i>
          <span className="text-3xl font-bold text-primary">145</span>
          <span className="text-medium-gray">Добавлено меток</span>
        </div>
        <div className="stat-card">
          <i className="fas fa-users text-3xl text-accent-teal mb-3"></i>
          <span className="text-3xl font-bold text-primary">1.2K</span>
          <span className="text-medium-gray">Подписчиков</span>
        </div>
      </div>

      {/* Достижения */}
      <div className="content-block">
        <h2 className="text-2xl font-bold mb-6">Мои Достижения</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="badge-item unlocked">
            <img src="https://via.placeholder.com/80/29BFB5/FFFFFF?text=🎉" alt="Первооткрыватель" />
            <h4 className="font-bold">Первооткрыватель</h4>
            <p className="text-sm">Добавлено 10+ новых меток</p>
          </div>
          <div className="badge-item unlocked">
            <img src="https://via.placeholder.com/80/FF9F1C/FFFFFF?text=📸" alt="Фото-мастер" />
            <h4 className="font-bold">Фото-мастер</h4>
            <p className="text-sm">Загружено 50+ качественных фото</p>
          </div>
          <div className="badge-item unlocked">
            <img src="https://via.placeholder.com/80/2B3D4D/FFFFFF?text=🗣️" alt="Знаток Мира" />
            <h4 className="font-bold">Знаток Мира</h4>
            <p className="text-sm">Более 100 комментариев</p>
          </div>
          <div className="badge-item">
            <img src="https://via.placeholder.com/80/D1D8E0/333333?text=🗺️" alt="Навигатор" />
            <h4 className="font-bold">Навигатор</h4>
            <p className="text-sm">Помог другим 10+ раз</p>
          </div>
          <div className="badge-item">
            <img src="https://via.placeholder.com/80/D1D8E0/333333?text=👑" alt="Мастер Влияния" />
            <h4 className="font-bold">Мастер Влияния</h4>
            <p className="text-sm">Достичь 10 уровня</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile; 