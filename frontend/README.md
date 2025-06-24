# Horizon Explorer

![GitHub last commit](https://img.shields.io/github/last-commit/simamakis/bestsite)
![GitHub issues](https://img.shields.io/github/issues/simamakis/bestsite)
![GitHub pull requests](https://img.shields.io/github/issues-pr/simamakis/bestsite)

Современное веб-приложение для путешественников с интерактивной картой, планировщиком маршрутов и системой общения.

## Основные функции

### Навигация
- 🗺️ Интерактивная карта с метками (Leaflet + кластеризация)
- 📍 Планировщик маршрутов
- 📅 Календарь событий

### Общение
- 💬 Многооконный чат с другими путешественниками
- 📱 Лента активности
- 📝 Блоги путешественников

### Дополнительные возможности
- 👑 PRO аккаунт с расширенными возможностями
- 🤝 Партнерская программа
- 🌟 Центр влияния

## Особенности интерфейса

- **Адаптивный сайдбар**: Компактное меню с возможностью расширения при наведении
- **Многооконный чат**: Возможность вести несколько диалогов одновременно
- **Гибкий layout**: Возможность комбинировать различные компоненты (карта + чат, календарь + блоги и т.д.)
- **Современный дизайн**: Использование Tailwind CSS и styled-components для стильного и отзывчивого интерфейса

## Технологии

- React + TypeScript
- Tailwind CSS + styled-components
- React Router
- Font Awesome иконки
- Leaflet + leaflet.markercluster
- Vite

## Установка и запуск

1. Клонируйте репозиторий:
   ```bash
   git clone [url-репозитория]
   cd best_site
   ```

2. Установите зависимости:
   ```bash
   npm install
   ```

3. Запустите проект в режиме разработки:
   ```bash
   npm run dev
   ```

4. Откройте [http://localhost:5173](http://localhost:5173) в браузере

## Структура проекта

```
src/
├── assets/            # Статические ресурсы
│   └── react.svg     # Логотип React
├── components/        # React компоненты
│   ├── Chat.tsx      # Список контактов для чата
│   ├── ChatWindows.tsx # Окна активных чатов
│   ├── ContentSelector.tsx # Селектор контента
│   ├── HashtagFilter.tsx # Фильтр по хэштегам
│   ├── Header.tsx    # Шапка приложения
│   ├── Sidebar.tsx   # Боковое меню
│   ├── Map/          # Компоненты карты
│   │   ├── Map.styles.ts # Стили карты
│   │   ├── Map.tsx   # Основной компонент карты
│   │   └── MarkerPopup.tsx # Попап для маркеров
│   └── YandexMap/    # Интеграция с Яндекс.Картами
│       ├── LazyYandexMap.tsx # Ленивая загрузка карты
│       └── YandexMap.tsx # Компонент Яндекс.Карты
├── config/           # Конфигурация
│   └── api.ts       # Настройки API
├── contexts/         # React контексты
│   ├── LayoutContext.tsx # Управление layout'ом
│   ├── SideContentContext.tsx # Контекст бокового контента
│   └── ThemeContext.tsx # Управление темой
├── hooks/           # Пользовательские хуки
│   └── useMapStyle.ts # Хук для стилей карты
├── i18n/            # Интернационализация
│   ├── index.ts    # Конфигурация i18n
│   └── translations/ # Переводы
│       ├── en.json # Английский
│       └── ru.json # Русский
├── layouts/         # Компоненты layout'а
│   └── MainLayout.tsx # Основной layout
├── pages/          # Страницы приложения
│   ├── Home.tsx   # Главная страница
│   ├── Map.tsx    # Страница карты
│   ├── Planner.tsx # Планировщик
│   └── Profile.tsx # Профиль пользователя
├── services/       # Сервисы
│   └── yandexMapsService.ts # Сервис Яндекс.Карт
├── styles/         # Стили
│   ├── custom.css  # Кастомные стили
│   └── popup.css   # Стили для попапов
├── types/          # TypeScript типы
│   ├── images.d.ts # Типы для изображений
│   └── leaflet.d.ts # Типы для Leaflet
├── utils/         # Утилиты
├── App.css        # Стили приложения
├── App.tsx        # Корневой компонент
├── index.css      # Глобальные стили
├── main.tsx       # Точка входа
├── postcss.d.ts   # Типы для PostCSS
├── routes.tsx     # Конфигурация маршрутов
└── vite-env.d.ts  # Типы для Vite
public/            # Публичные статические файлы
└── vite.svg      # Иконка Vite
```

## Разработка

### Команды

- `npm run dev` - Запуск сервера разработки
- `npm run build` - Сборка проекта
- `npm run preview` - Предпросмотр собранного проекта
- `npm run lint` - Проверка кода линтером

### Стилизация

Проект использует Tailwind CSS и styled-components. Основные цвета и настройки — в `tailwind.config.js` и в styled-компонентах.

## Лицензия

MIT

## Работа с git

1. Инициализация:
   ```bash
   git init
   ```
2. .gitignore:
   ```
   node_modules/
   dist/
   .env
   .env.local
   .DS_Store
   *.log
   ```
3. Первый коммит:
   ```bash
   git add .
   git commit -m "Инициализация проекта"
   ```
4. Привязка к удалённому репозиторию и пуш:
   ```bash
   git remote add origin https://github.com/username/repository.git
   git push -u origin main
   ```

## Установка и запуск

### Создание репозитория

1. Инициализируйте Git в проекте:
```bash
git init
```

2. Создайте файл .gitignore:
```bash
node_modules/
dist/
.env
.env.local
.DS_Store
*.log
```

3. Добавьте файлы в индекс и создайте первый коммит:
```bash
git add .
git commit -m "Инициализация проекта"
```

4. Создайте репозиторий на GitHub/GitLab/Bitbucket

5. Привяжите локальный репозиторий к удаленному:
```bash
git remote add origin https://github.com/username/repository.git
```

6. Отправьте код в удаленный репозиторий:
```bash
git push -u origin main
```

### Установка проекта

1. Клонируйте репозиторий:
```bash
git clone [url-репозитория]
cd best_site
```

