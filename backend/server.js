import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db.js'; // Импортируем настроенный пул соединений с БД
import { fileURLToPath } from 'url';
import path from 'path';

// --- НАЧАЛО: НОВЫЕ ИМПОРТЫ ДЛЯ ЗАГРУЗКИ ФАЙЛОВ ---
import multer from 'multer';
import fs from 'fs';
// --- КОНЕЦ: НОВЫЕ ИМПОРТЫ ---

dotenv.config(); // Загружаем переменные окружения из .env

const app = express();
const PORT = process.env.SERVER_PORT || 3000; // Берем порт из .env или используем 3000

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware (промежуточное ПО)
app.use(cors()); // Включаем CORS, чтобы фронтенд мог отправлять запросы
app.use(express.json()); // Позволяет Express понимать JSON-данные, которые отправляет фронтенд

// --- НАЧАЛО: НАСТРОЙКА ДЛЯ ОБСЛУЖИВАНИЯ СТАТИЧЕСКИХ ФАЙЛОВ ---
// Эта строчка делает папку 'public' доступной из браузера.
// То есть, файл public/uploads/image.jpg будет доступен по URL /uploads/image.jpg
app.use(express.static('public'));

// --- НАЧАЛО: НАСТРОЙКА MULTER ДЛЯ СОХРАНЕНИЯ ФАЙЛОВ ---
const uploadDir = 'public/uploads';
// Проверяем, существует ли директория, и создаем ее, если нет
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Настраиваем, куда и под каким именем сохранять файлы
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, 'public', 'uploads'));
  },
  filename: function (req, file, cb) {
    // Генерируем уникальное имя файла
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'image-' + uniqueSuffix + ext);
  }
});

const upload = multer({ storage: storage });
// --- КОНЕЦ: НАСТРОЙКА MULTER ---

// --- Тестовый маршрут (для проверки, что сервер работает) ---
app.get('/', (req, res) => {
  res.send('Бэкенд Horizon Explorer запущен!');
});

// --- API для маркеров ---

// GET /api/markers: Получить все маркеры из базы данных
app.get('/api/markers', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM map_markers'); // Выбираем все из таблицы map_markers
    res.json(result.rows); // Отправляем результат (строки таблицы) в формате JSON
  } catch (err) {
    console.error('Ошибка при получении маркеров:', err);
    res.status(500).json({ message: 'Ошибка сервера при получении маркеров.' });
  }
});

// POST /api/markers: Создать новый маркер в базе данных
app.post('/api/markers', async (req, res) => {
  const {
    title,
    description,
    latitude,
    longitude,
    address,
    category,
    subcategory,
    photo_urls,
    hashtags,
    visibility,
  } = req.body; // Получаем данные маркера из тела запроса фронтенда

  // !!! ВАЖНО: Эти значения должны браться из сессии реального пользователя !!!
  // Пока что используем заглушки для демонстрации
  const creator_id = '5605d5f4-504b-4eb4-b43f-fae34a63586b'; // ИСХОДИТ ИЗ ВАШЕЙ ТАБЛИЦЫ USERS
  const author_name = 'Тестовый Автор'; // Замените на имя пользователя

  try {
    const result = await pool.query(
      `INSERT INTO map_markers (
        creator_id, title, description, latitude, longitude, address, category, subcategory,
        photo_urls, hashtags, visibility, author_name, created_at, updated_at,
        rating, rating_count, is_verified, likes_count, comments_count, shares_count
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW(),
        0, 0, FALSE, 0, 0, 0
      ) RETURNING *`, // RETURNING * очень важно! Он возвращает созданную запись с её ID из БД
      [
        creator_id, title, description, latitude, longitude, address, category, subcategory,
        photo_urls, hashtags, visibility, author_name
      ]
    );
    res.status(201).json(result.rows[0]); // Отправляем фронтенду созданный маркер (первую строку)
  } catch (err) {
    console.error('Ошибка при создании маркера:', err);
    res.status(500).json({ message: 'Ошибка сервера при создании маркера.' });
  }
});

// --- НАЧАЛО: НОВЫЙ МАРШРУТ ДЛЯ ЗАГРУЗКИ ФОТО К МЕТКЕ ---
// upload.single('image') - это middleware от multer. Он ищет в запросе файл с именем 'image'.
app.post('/api/markers/:id/photos', upload.single('image'), async (req, res) => {
  const { id } = req.params; // Получаем ID метки из URL

  if (!req.file) {
    return res.status(400).json({ message: 'Файл не был загружен.' });
  }

  // Формируем ПОЛНЫЙ публичный URL для сохраненного файла
  const photoUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

  try {
    // Выполняем SQL-запрос, чтобы добавить новый URL в массив photo_urls
    // array_append - это функция PostgreSQL для добавления элемента в массив
    const result = await pool.query(
      'UPDATE map_markers SET photo_urls = array_append(photo_urls, $1) WHERE id = $2 RETURNING *',
      [photoUrl, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Метка с таким ID не найдена.' });
    }

    // Отправляем обновленные данные метки обратно на фронтенд
    res.status(200).json(result.rows[0]);

  } catch (err) {
    console.error('Ошибка при добавлении фото к метке:', err);
    res.status(500).json({ message: 'Ошибка сервера при добавлении фото.' });
  }
});
// --- КОНЕЦ: НОВЫЙ МАРШРУТ ДЛЯ ЗАГРУЗКИ ФОТО ---

app.post('/api/marker/photo', upload.single('photo'), async (req, res) => {
  try {
    // req.file содержит информацию о загруженном файле
    // req.body.markerId — id маркера, если нужно

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Формируем путь для фронта (например, /uploads/image-12345.jpg)
    const photoUrl = '/uploads/' + req.file.filename;

    // Здесь можно обновить запись маркера в базе, если нужно

    // Возвращаем ссылку на фото
    res.json({ photoUrl });
  } catch (err) {
    console.error('Ошибка при загрузке фото:', err);
    res.status(500).json({ error: 'Ошибка сервера при загрузке фото' });
  }
});

// --- Запуск сервера ---
app.listen(PORT, () => {
  console.log(`Сервер бэкенда запущен на порту ${PORT}`);
  console.log(`Проверить можно здесь: http://localhost:${PORT}`);
  console.log(`API для маркеров: http://localhost:${PORT}/api/markers`);
});

app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

app.use((req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "img-src 'self' http://localhost:3000 https://via.placeholder.com data: blob: https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com https://unpkg.com"
  );
  next();
});