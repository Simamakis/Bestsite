// backend/routes/posts.js
import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import pool from '../../db.js';

const router = express.Router();

// GET /api/posts - Получить все посты
router.get('/posts', async (req, res) => {
  try {
    const { limit = 50, offset = 0, search, sort = 'created_at DESC' } = req.query;
    
    // Проверяем наличие колонок likes_count и comments_count
    const checkColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'posts' 
        AND column_name IN ('likes_count', 'comments_count')
    `);
    
    const hasLikesCount = checkColumns.rows.some(r => r.column_name === 'likes_count');
    const hasCommentsCount = checkColumns.rows.some(r => r.column_name === 'comments_count');
    
    // Формируем SELECT с учетом наличия колонок
    const likesCountExpr = hasLikesCount ? 'COALESCE(p.likes_count, 0)' : '0';
    const commentsCountExpr = hasCommentsCount ? 'COALESCE(p.comments_count, 0)' : '0';
    
    // Проверяем наличие колонки photo_urls
    const checkPhotoUrls = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'posts' 
        AND column_name = 'photo_urls'
    `);
    const hasPhotoUrls = checkPhotoUrls.rows.length > 0;
    const photoUrlsExpr = hasPhotoUrls ? 'p.photo_urls' : 'NULL as photo_urls';
    
    let query = `
      SELECT 
        p.id,
        p.title,
        p.body,
        p.author_id,
        u.username as author_name,
        p.created_at,
        p.updated_at,
        p.marker_id,
        p.route_id,
        p.event_id,
        ${photoUrlsExpr},
        ${likesCountExpr} as likes_count,
        ${commentsCountExpr} as comments_count,
        false as is_liked
      FROM posts p
      LEFT JOIN users u ON u.id::text = p.author_id
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;
    
    // Поиск по тексту
    if (search) {
      query += ` AND (p.title ILIKE $${paramIndex} OR p.body ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }
    
    // Сортировка
    const validSortFields = ['created_at', 'updated_at', 'title'];
    const sortField = sort.split(' ')[0];
    const sortDirection = sort.split(' ')[1] || 'DESC';
    
    // Для likes_count используем вычисляемое значение
    if (sortField === 'likes_count' && hasLikesCount) {
      query += ` ORDER BY ${likesCountExpr} ${sortDirection}`;
    } else if (validSortFields.includes(sortField)) {
      query += ` ORDER BY p.${sortField} ${sortDirection}`;
    } else {
      query += ` ORDER BY p.created_at DESC`;
    }
    
    // Лимит и оффсет
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit), parseInt(offset));
    
    const result = await pool.query(query, params);
    
    // Получаем общее количество постов для пагинации
    let countQuery = `
      SELECT COUNT(*) as total
      FROM posts p
      WHERE 1=1
    `;
    
    const countParams = [];
    if (search) {
      countQuery += ` AND (p.title ILIKE $1 OR p.body ILIKE $1)`;
      countParams.push(`%${search}%`);
    }
    
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);
    
    res.json({
      data: result.rows,
      total: total
    });
  } catch (err) {
    console.error('Ошибка при получении постов:', err);
    res.status(500).json({ message: 'Ошибка сервера при получении постов.' });
  }
});

// GET /api/posts/:id - Получить пост по ID
router.get('/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Проверяем наличие колонок likes_count и comments_count
    const checkColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'posts' 
        AND column_name IN ('likes_count', 'comments_count')
    `);
    
    const hasLikesCount = checkColumns.rows.some(r => r.column_name === 'likes_count');
    const hasCommentsCount = checkColumns.rows.some(r => r.column_name === 'comments_count');
    
    const likesCountExpr = hasLikesCount ? 'COALESCE(p.likes_count, 0)' : '0';
    const commentsCountExpr = hasCommentsCount ? 'COALESCE(p.comments_count, 0)' : '0';
    
    // Проверяем наличие колонки photo_urls
    const checkPhotoUrls = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'posts' 
        AND column_name = 'photo_urls'
    `);
    const hasPhotoUrls = checkPhotoUrls.rows.length > 0;
    const photoUrlsExpr = hasPhotoUrls ? 'p.photo_urls' : 'NULL as photo_urls';
    
    const result = await pool.query(`
      SELECT 
        p.id,
        p.title,
        p.body,
        p.author_id,
        u.username as author_name,
        p.created_at,
        p.updated_at,
        p.marker_id,
        p.route_id,
        p.event_id,
        ${photoUrlsExpr},
        ${likesCountExpr} as likes_count,
        ${commentsCountExpr} as comments_count,
        false as is_liked
      FROM posts p
      LEFT JOIN users u ON u.id::text = p.author_id
      WHERE p.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Пост не найден' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Ошибка при получении поста:', err);
    res.status(500).json({ message: 'Ошибка сервера при получении поста.' });
  }
});

// POST /api/posts - Создать новый пост
router.post('/posts', authenticateToken, async (req, res) => {
  try {
    const { title, body, marker_id, route_id, event_id, photo_urls } = req.body;
    const author_id = req.user.id;
    
    console.log('📝 POST /api/posts - Входящие данные:', {
      title,
      body: body ? `${body.substring(0, 100)}...` : 'пусто',
      marker_id,
      route_id,
      event_id,
      photo_urls: photo_urls ? (typeof photo_urls === 'string' ? photo_urls.substring(0, 100) : 'массив') : 'нет',
      author_id
    });
    
    // Проверяем наличие колонки photo_urls
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'posts' 
        AND column_name = 'photo_urls'
    `);
    
    const hasPhotoUrls = checkColumn.rows.length > 0;
    console.log('📊 Колонка photo_urls существует:', hasPhotoUrls);
    
    // Формируем запрос с учетом наличия колонки
    let query, values;
    if (hasPhotoUrls) {
      query = `
        INSERT INTO posts (
          title, body, author_id, marker_id, route_id, event_id, photo_urls,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW()) 
        RETURNING *
      `;
      values = [title || null, body || null, author_id, marker_id || null, route_id || null, event_id || null, photo_urls || null];
    } else {
      query = `
        INSERT INTO posts (
          title, body, author_id, marker_id, route_id, event_id,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW()) 
        RETURNING *
      `;
      values = [title || null, body || null, author_id, marker_id || null, route_id || null, event_id || null];
    }
    
    console.log('📤 Выполняем запрос с параметрами:', values.map((v, i) => `$${i+1}=${v ? (typeof v === 'string' ? v.substring(0, 50) : v) : 'null'}`));
    
    const result = await pool.query(query, values);
    
    console.log('✅ Пост создан в БД:', {
      id: result.rows[0].id,
      title: result.rows[0].title,
      marker_id: result.rows[0].marker_id,
      route_id: result.rows[0].route_id,
      event_id: result.rows[0].event_id,
      photo_urls: result.rows[0].photo_urls
    });
    
    // Добавляем photo_urls в ответ, если его нет в базе
    const responseData = { ...result.rows[0] };
    if (!hasPhotoUrls && photo_urls) {
      responseData.photo_urls = photo_urls;
    }
    
    res.status(201).json(responseData);
  } catch (err) {
    console.error('❌ Ошибка при создании поста:', err);
    res.status(500).json({ message: 'Ошибка при создании поста', error: err.message });
  }
});

export default router;
