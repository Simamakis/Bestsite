# ГеоБлог.рф — Backend

![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![Express](https://img.shields.io/badge/Express-4.x-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13+-blue)
![TypeORM](https://img.shields.io/badge/TypeORM-0.3.x-orange)

Серверная часть проекта **ГеоБлог.рф** — революционной платформы для создания **интерактивных блогов** с интеграцией карт, маршрутов, событий и чата в реальном времени.

## 🚀 Инновационная концепция

**ГеоБлог.рф** — это первая в мире платформа для создания **интерактивных блогов**, где:
- 📝 **Текст** объединяется с **картами** и **маршрутами**
- 🗺️ **Геолокация** становится частью истории
- ⏰ **События** привязываются к времени и месту
- 💬 **Чат** позволяет обсуждать контент в реальном времени
- 📚 **Блоги** трансформируются в **интерактивные книги**

## 🛠️ Технологии

### Backend Stack
- **Node.js 18+** - среда выполнения JavaScript
- **Express.js 4.x** - веб-фреймворк для создания API
- **TypeScript** - типизированный JavaScript
- **TypeORM 0.3.x** - ORM для работы с базой данных
- **PostgreSQL 13+** - реляционная база данных
- **JWT** - аутентификация и авторизация
- **bcrypt** - хеширование паролей
- **WebSocket** - реальное время для чата

### Дополнительные библиотеки
- **pg** - драйвер PostgreSQL для Node.js
- **cors** - middleware для CORS
- **helmet** - безопасность HTTP заголовков
- **morgan** - логирование HTTP запросов
- **dotenv** - управление переменными окружения

## 🚀 Быстрый старт

### Предварительные требования
- **Node.js 18+**
- **PostgreSQL 13+**
- **npm** или **yarn**

### Установка и настройка

1. **Клонируйте репозиторий:**
   ```bash
   git clone https://github.com/simamakis/bestsite.git
   cd best_site/backend
   ```

2. **Установите зависимости:**
   ```bash
   npm install
   ```

3. **Настройте базу данных:**
   ```bash
   # Создайте базу данных PostgreSQL
   createdb bestsite
   
   # Или используйте существующую
   ```

4. **Настройте переменные окружения:**
   ```bash
   cp .env.example .env
   # Отредактируйте .env файл
   ```

5. **Запустите миграции:**
   ```bash
   npm run migration:run
   ```

6. **Запустите сервер:**
   ```bash
   npm run dev
   ```

7. **Проверьте работу:**
   ```
   http://localhost:3002/api/health
   ```

## 📁 Структура проекта

```
backend/
├── src/
│   ├── controllers/        # Контроллеры API
│   │   ├── userController.js      # Управление пользователями
│   │   ├── blogController.js      # Управление интерактивными блогами
│   │   ├── bookController.js      # Управление книгами из блогов
│   │   ├── activityController.js  # Система активности пользователей
│   │   ├── chatController.js      # Управление чатом
│   │   ├── eventController.js     # Управление событиями
│   │   └── friendsController.js   # Управление друзьями
│   ├── database/          # Конфигурация базы данных
│   │   ├── config/
│   │   │   └── database.config.ts # Конфигурация TypeORM
│   │   └── migrations/    # Миграции базы данных
│   │       ├── 1234567890-CreateUsers.ts
│   │       ├── 1234567891-CreateMarkers.ts
│   │       ├── 1234567892-CreateRoutes.ts
│   │       ├── 1234567893-CreateBlogs.ts
│   │       ├── 1234567894-CreateBooks.ts
│   │       └── 1234567895-CreateActivities.ts
│   ├── entities/          # Сущности TypeORM
│   │   ├── User.ts        # Модель пользователя
│   │   ├── Blog.ts        # Модель интерактивного блога
│   │   ├── Book.ts        # Модель книги
│   │   ├── Activity.ts    # Модель активности
│   │   ├── Marker.ts      # Модель метки
│   │   ├── Route.ts       # Модель маршрута
│   │   ├── RouteWaypoint.ts # Модель точки маршрута
│   │   ├── ChatRoom.ts    # Модель комнаты чата
│   │   ├── ChatMessage.ts # Модель сообщения чата
│   │   └── Event.ts       # Модель события
│   ├── middleware/        # Middleware
│   │   ├── auth.js        # Аутентификация JWT
│   │   ├── validation.js  # Валидация данных
│   │   └── zoneGuard.js   # Защита зон
│   ├── routes/           # Маршруты API
│   │   ├── userRoutes.js  # Маршруты пользователей
│   │   ├── blogRoutes.js  # Маршруты интерактивных блогов
│   │   ├── bookRoutes.js  # Маршруты книг
│   │   ├── activityRoutes.js # Маршруты активности
│   │   ├── chatRoutes.js  # Маршруты чата
│   │   ├── eventRoutes.js # Маршруты событий
│   │   └── friendRoutes.js # Маршруты друзей
│   ├── utils/            # Утилиты
│   │   ├── jwt.js         # JWT утилиты
│   │   ├── password.js    # Хеширование паролей
│   │   └── zoneGuard.js   # Защита зон
│   └── server.js         # Точка входа сервера
├── ws/                   # WebSocket сервер для чата
│   ├── chat_server.php   # PHP WebSocket сервер
│   └── vendor/           # Composer зависимости
├── scripts/              # Скрипты и парсеры
│   ├── events-parser/    # Парсер событий
│   └── wayatom-parser/   # Парсер данных WayAtom
├── logs/                 # Логи приложения
├── public/              # Публичные файлы
│   └── uploads/         # Загруженные файлы
├── database.config.cjs  # Конфигурация БД (CommonJS)
├── ormconfig.json       # Конфигурация TypeORM
├── package.json
└── tsconfig.json
```

## 🔧 Конфигурация

### Переменные окружения (.env)
```env
# База данных
DB_HOST=localhost
DB_PORT=5432
DB_USER=bestuser_temp
DB_PASSWORD=55555
DB_DATABASE=bestsite

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h

# Сервер
PORT=3002
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:5175

# Логирование
LOG_LEVEL=info
LOG_FILE=logs/app.log

# WebSocket
WS_PORT=8080
WS_HOST=localhost
```

## 📋 Команды

```bash
# Разработка
npm run dev          # Запуск в режиме разработки
npm start            # Запуск production сервера
npm run build        # Сборка TypeScript

# База данных
npm run migration:generate -- -n MigrationName  # Генерация миграции
npm run migration:run        # Запуск миграций
npm run migration:revert     # Откат последней миграции
npm run schema:sync          # Синхронизация схемы

# Тестирование
npm run test         # Запуск тестов
npm run test:watch   # Тесты в режиме наблюдения

# Линтинг
npm run lint         # ESLint проверка
npm run lint:fix     # Автоисправление ESLint

# Утилиты
npm run seed         # Заполнение тестовыми данными
npm run clean        # Очистка временных файлов
```

## 🔌 API Endpoints

### Аутентификация
```
POST   /api/users/register     # Регистрация пользователя
POST   /api/users/login        # Вход в систему
POST   /api/users/logout       # Выход из системы
GET    /api/users/profile      # Получение профиля
PUT    /api/users/profile      # Обновление профиля
```

### Интерактивные блоги
```
GET    /api/blogs              # Получение всех блогов
POST   /api/blogs              # Создание интерактивного блога
GET    /api/blogs/:id          # Получение блога по ID
PUT    /api/blogs/:id          # Обновление блога
DELETE /api/blogs/:id          # Удаление блога
POST   /api/blogs/:id/publish  # Публикация блога
POST   /api/blogs/:id/draft    # Сохранение как черновик
```

### Книги из блогов
```
GET    /api/books              # Получение всех книг
POST   /api/books              # Создание книги из блогов
GET    /api/books/:id          # Получение книги по ID
PUT    /api/books/:id          # Обновление книги
DELETE /api/books/:id          # Удаление книги
POST   /api/books/:id/publish  # Публикация книги
```

### Система активности
```
GET    /api/activities         # Получение активности пользователя
POST   /api/activities         # Создание записи активности
GET    /api/activities/stats   # Статистика активности
GET    /api/activities/types   # Типы активности
```

### Маркеры
```
GET    /api/markers            # Получение всех маркеров
POST   /api/markers            # Создание маркера
GET    /api/markers/:id        # Получение маркера по ID
PUT    /api/markers/:id        # Обновление маркера
DELETE /api/markers/:id        # Удаление маркера
```

### Маршруты
```
GET    /api/routes             # Получение всех маршрутов
POST   /api/routes             # Создание маршрута
GET    /api/routes/:id         # Получение маршрута по ID
PUT    /api/routes/:id         # Обновление маршрута
DELETE /api/routes/:id         # Удаление маршрута
```

### Чат
```
GET    /api/chat/hashtag-rooms           # Получение комнат чата
POST   /api/chat/hashtag-rooms           # Создание комнаты
GET    /api/chat/hashtag-rooms/:id       # Получение комнаты
GET    /api/chat/hashtag-rooms/:id/messages # Сообщения комнаты
POST   /api/chat/hashtag-rooms/:id/messages # Отправка сообщения
POST   /api/chat/archive/:id             # Архивирование комнаты
POST   /api/chat/delete/:id              # Удаление комнаты
POST   /api/chat/restore/:id             # Восстановление комнаты
```

### События
```
GET    /api/events             # Получение всех событий
POST   /api/events             # Создание события
GET    /api/events/:id         # Получение события по ID
PUT    /api/events/:id         # Обновление события
DELETE /api/events/:id         # Удаление события
```

## 🗄️ База данных

### Основные таблицы
- **users** - пользователи системы
- **blogs** - интерактивные блоги
- **books** - книги, созданные из блогов
- **activities** - система активности пользователей
- **markers** - метки на карте
- **routes** - маршруты
- **route_waypoints** - точки маршрутов
- **chat_rooms** - комнаты чата
- **chat_messages** - сообщения чата
- **events** - события
- **user_friends** - друзья пользователей

### Инновационные возможности
- **Геолокационная привязка** блогов к местам
- **Временная привязка** событий к блогам
- **Интерактивные элементы** в блогах
- **Трансформация блогов** в книги
- **Система активности** для отслеживания действий

## 🔐 Безопасность

### Аутентификация
- **JWT токены** для аутентификации
- **bcrypt** для хеширования паролей
- **Middleware** для защиты маршрутов
- **Zone Guard** для защиты географических зон

### Валидация
- **Валидация входных данных** на всех endpoints
- **Санитизация** пользовательского ввода
- **Rate limiting** для защиты от DDoS

### CORS
- **Настройка CORS** для фронтенда
- **Белый список** разрешенных доменов

## 📊 Логирование

### Уровни логирования
- **error** - критические ошибки
- **warn** - предупреждения
- **info** - информационные сообщения
- **debug** - отладочная информация

### Файлы логов
- **logs/app.log** - основные логи
- **logs/error.log** - логи ошибок
- **Консоль** - в режиме разработки

## 🧪 Тестирование

### Unit тесты
```bash
npm run test
```

### Интеграционные тесты
```bash
npm run test:integration
```

### Тестовые данные
```bash
npm run seed
```

## 🚀 Развертывание

### Production
```bash
# Сборка
npm run build

# Запуск
npm start

# Или с PM2
pm2 start ecosystem.config.js
```

### Docker
```bash
# Сборка образа
docker build -t wayatom-backend .

# Запуск контейнера
docker run -p 3002:3002 wayatom-backend
```

## 📊 Мониторинг

### Health Check
```
GET /api/health
```

### Метрики
- **Время ответа** API
- **Количество запросов**
- **Ошибки** и их типы
- **Использование памяти**
- **Активность пользователей**

## 🌟 Уникальные возможности

### Интерактивные блоги
- **Геолокационная привязка** контента
- **Интеграция с картами** и маршрутами
- **Временная привязка** событий
- **Интерактивные элементы** (изображения, ссылки, маркеры)
- **Система черновиков** и публикации

### Система книг
- **Трансформация блогов** в книги
- **Кастомные обложки** с градиентами
- **Динамические шаблоны** книг
- **Продвинутый редактор** обложек
- **Экспорт** в различные форматы

### Система активности
- **60+ типов активности** пользователей
- **Цветовая кодировка** действий
- **Статистика** и аналитика
- **Уведомления** в реальном времени

## 🤝 Разработка

### Git Workflow
1. **Создайте** feature ветку
2. **Внесите** изменения
3. **Напишите** тесты
4. **Создайте** Pull Request

### Code Style
- **ESLint** для проверки кода
- **Prettier** для форматирования
- **TypeScript** для типизации

## 📞 Контакты

- **Автор:** Максим Иванов (Simakis)
- **Email:** simakis@gmail.com
- **GitHub:** [@simamakis](https://github.com/simamakis)

---

**WayAtom Backend — революционная платформа для интерактивных блогов** 🚀📚✨