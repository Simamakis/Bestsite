import pool from '../../db.js';
import { isWithinRussiaBounds } from '../middleware/russiaValidation.js';

// Создание события
export const createEvent = async (req, res) => {
  const {
    title,
    description,
    start_datetime,
    end_datetime,
    location,
    category,
    max_participants,
    is_public,
    photo_urls,
    hashtags,
    event_type = 'meetup',
    timezone = 'UTC',
    price = 0,
    is_recurring = false,
    recurrence_rule,
    cover_image_url,
    requires_approval = false,
    status = 'active',
    // Поля для внешних событий
    external_id,
    external_source,
    external_url,
    image_url,
    attendees_count,
    organizer,
    latitude,
    longitude
  } = req.body;

  const creator_id = req.user.id;

  try {
    // Получаем имя создателя
    const userResult = await pool.query(
      'SELECT username FROM users WHERE id = $1',
      [creator_id]
    );
    const author_name = userResult.rows[0]?.username || 'Неизвестный автор';

    const result = await pool.query(
      `INSERT INTO events (
        creator_id, title, description, event_type, start_datetime, end_datetime, 
        location, category, max_participants, is_public, photo_urls, hashtags, 
        author_name, created_at, updated_at, participants_count, likes_count, comments_count,
        timezone, price, is_recurring, recurrence_rule, cover_image_url, requires_approval, status,
        external_id, external_source, external_url, image_url, attendees_count, organizer, latitude, longitude
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW(), 0, 0, 0,
        $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28
      ) RETURNING *`,
      [
        creator_id, title, description, event_type, start_datetime, end_datetime, 
        location, category, max_participants, is_public, photo_urls, hashtags, author_name,
        timezone, price, is_recurring, recurrence_rule, cover_image_url, requires_approval, status,
        external_id, external_source, external_url, image_url, attendees_count, organizer, latitude, longitude
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера при создании события.' });
  }
};

// Получение всех событий
export const getEvents = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*, e.is_user_modified, e.used_in_blogs, u.username as creator_name 
      FROM events e 
      LEFT JOIN users u ON e.creator_id = u.id 
      WHERE e.is_public = true OR e.creator_id = $1
      ORDER BY e.start_datetime ASC
    `, [req.user?.userId || null]);

    // Фильтруем события только в пределах РФ
    const russiaEvents = result.rows.filter(event => {
      if (event.latitude && event.longitude) {
        return isWithinRussiaBounds(event.latitude, event.longitude);
      }
      return true; // Если нет координат, оставляем событие
    });

    res.json(russiaEvents);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера при получении событий.' });
  }
};

// Получение события по ID
export const getEventById = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(`
      SELECT e.*, e.is_user_modified, e.used_in_blogs, u.username as creator_name 
      FROM events e 
      LEFT JOIN users u ON e.creator_id = u.id 
      WHERE e.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Событие не найдено.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера при получении события.' });
  }
};

// Поиск внешних событий
export const searchExternalEvents = async (req, res) => {
  const {
    location,
    latitude,
    longitude,
    radius = 25,
    start_date,
    end_date,
    category,
    query,
    limit = 20
  } = req.query;

  try {
    // Здесь будет интеграция с внешними API
    // Пока возвращаем заглушку
    const mockEvents = [
      {
        id: 'external_1',
        title: 'Конференция по технологиям',
        description: 'Ежегодная конференция разработчиков',
        start_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        location: { address: 'Москва, ул. Тверская, 1' },
        category: 'technology',
        source: 'eventbrite',
        attendees_count: 150,
        price: 'Бесплатно',
        organizer: 'Tech Community'
      }
    ];

    res.json(mockEvents);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера при поиске событий.' });
  }
};

// Обновление события
export const updateEvent = async (req, res) => {
  const { id } = req.params;
  const {
    title,
    description,
    start_datetime,
    end_datetime,
    location,
    category,
    max_participants,
    is_public,
    photo_urls,
    hashtags,
    event_type
  } = req.body;

  try {
    // Проверяем, что пользователь является создателем события
    const eventResult = await pool.query(
      'SELECT creator_id FROM events WHERE id = $1',
      [id]
    );

    if (eventResult.rows.length === 0) {
      return res.status(404).json({ message: 'Событие не найдено.' });
    }

    if (eventResult.rows[0].creator_id !== req.user.id) {
      return res.status(403).json({ message: 'Нет прав для редактирования этого события.' });
    }

    const result = await pool.query(
      `UPDATE events SET 
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        start_datetime = COALESCE($3, start_datetime),
        end_datetime = COALESCE($4, end_datetime),
        location = COALESCE($5, location),
        category = COALESCE($6, category),
        max_participants = COALESCE($7, max_participants),
        is_public = COALESCE($8, is_public),
        photo_urls = COALESCE($9, photo_urls),
        hashtags = COALESCE($10, hashtags),
        event_type = COALESCE($11, event_type),
        updated_at = NOW()
      WHERE id = $12 RETURNING *`,
      [title, description, start_datetime, end_datetime, location, category, 
       max_participants, is_public, photo_urls, hashtags, event_type, id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера при обновлении события.' });
  }
};

// Удаление события
export const deleteEvent = async (req, res) => {
  const { id } = req.params;

  try {
    // Проверяем, что пользователь является создателем события
    const eventResult = await pool.query(
      'SELECT creator_id FROM events WHERE id = $1',
      [id]
    );

    if (eventResult.rows.length === 0) {
      return res.status(404).json({ message: 'Событие не найдено.' });
    }

    if (eventResult.rows[0].creator_id !== req.user.id) {
      return res.status(403).json({ message: 'Нет прав для удаления этого события.' });
    }

    await pool.query('DELETE FROM events WHERE id = $1', [id]);

    res.json({ message: 'Событие успешно удалено.' });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера при удалении события.' });
  }
};

// Присоединение к событию
export const joinEvent = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  try {
    // Проверяем, что событие существует и публичное
    const eventResult = await pool.query(
      'SELECT id, is_public, max_participants, participants_count FROM events WHERE id = $1',
      [id]
    );

    if (eventResult.rows.length === 0) {
      return res.status(404).json({ message: 'Событие не найдено.' });
    }

    const event = eventResult.rows[0];

    if (!event.is_public) {
      return res.status(403).json({ message: 'Это событие не является публичным.' });
    }

    if (event.max_participants && event.participants_count >= event.max_participants) {
      return res.status(400).json({ message: 'Достигнуто максимальное количество участников.' });
    }

    // Проверяем, не присоединился ли уже пользователь
    const existingParticipant = await pool.query(
      'SELECT id FROM event_participants WHERE event_id = $1 AND user_id = $2',
      [id, user_id]
    );

    if (existingParticipant.rows.length > 0) {
      return res.status(400).json({ message: 'Вы уже присоединились к этому событию.' });
    }

    // Добавляем участника
    await pool.query(
      'INSERT INTO event_participants (event_id, user_id, joined_at) VALUES ($1, $2, NOW())',
      [id, user_id]
    );

    // Увеличиваем счетчик участников
    await pool.query(
      'UPDATE events SET participants_count = participants_count + 1 WHERE id = $1',
      [id]
    );

    res.json({ message: 'Вы успешно присоединились к событию.' });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера при присоединении к событию.' });
  }
};
