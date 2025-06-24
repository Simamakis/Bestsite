    import pg from 'pg';
    import dotenv from 'dotenv';

    dotenv.config(); // Загружаем переменные окружения из .env

    const pool = new pg.Pool({
      user: process.env.DB_USER,
      host: process.env.DB_HOST,
      database: process.env.DB_DATABASE,
      password: process.env.DB_PASSWORD,
      port: parseInt(process.env.DB_PORT || '5432', 10),
    });

    pool.on('error', (err) => {
      console.error('Неожиданная ошибка в пуле БД:', err);
      process.exit(-1); // Выходим из процесса, если есть фатальная ошибка БД
    });

    console.log('Пул базы данных инициализирован.');

    export default pool;