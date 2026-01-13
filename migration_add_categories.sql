-- Миграция для добавления поля categories в таблицы map_markers и travel_routes
-- Выполнить в базе данных

-- Добавляем поле categories в таблицу map_markers
ALTER TABLE map_markers 
ADD COLUMN IF NOT EXISTS categories JSONB DEFAULT '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb;

-- Добавляем поле categories в таблицу travel_routes  
ALTER TABLE travel_routes
ADD COLUMN IF NOT EXISTS categories JSONB DEFAULT '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb;

-- Мигрируем существующие данные (если есть поле purpose)
-- Сначала проверяем, есть ли поле purpose в таблицах
DO $$
BEGIN
    -- Для map_markers
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'map_markers' AND column_name = 'purpose') THEN
        UPDATE map_markers 
        SET categories = CASE 
          WHEN purpose = 'personal' THEN '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb
          WHEN purpose = 'post' THEN '{"personal": true, "post": true, "blog": false, "event": false}'::jsonb
          WHEN purpose = 'blog' THEN '{"personal": true, "post": false, "blog": true, "event": false}'::jsonb
          WHEN purpose = 'event' THEN '{"personal": true, "post": false, "blog": false, "event": true}'::jsonb
          WHEN purpose = 'draft' THEN '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb
          ELSE '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb
        END;
    END IF;
    
    -- Для travel_routes
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'travel_routes' AND column_name = 'purpose') THEN
        UPDATE travel_routes 
        SET categories = CASE 
          WHEN purpose = 'personal' THEN '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb
          WHEN purpose = 'post' THEN '{"personal": true, "post": true, "blog": false, "event": false}'::jsonb
          WHEN purpose = 'blog' THEN '{"personal": true, "post": false, "blog": true, "event": false}'::jsonb
          WHEN purpose = 'event' THEN '{"personal": true, "post": false, "blog": false, "event": true}'::jsonb
          WHEN purpose = 'draft' THEN '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb
          ELSE '{"personal": true, "post": false, "blog": false, "event": false}'::jsonb
        END;
    END IF;
END $$;

-- Создаем индексы для быстрого поиска по категориям
CREATE INDEX IF NOT EXISTS idx_map_markers_categories_post ON map_markers USING GIN ((categories->'post'));
CREATE INDEX IF NOT EXISTS idx_map_markers_categories_blog ON map_markers USING GIN ((categories->'blog'));
CREATE INDEX IF NOT EXISTS idx_map_markers_categories_event ON map_markers USING GIN ((categories->'event'));

CREATE INDEX IF NOT EXISTS idx_travel_routes_categories_post ON travel_routes USING GIN ((categories->'post'));
CREATE INDEX IF NOT EXISTS idx_travel_routes_categories_blog ON travel_routes USING GIN ((categories->'blog'));
CREATE INDEX IF NOT EXISTS idx_travel_routes_categories_event ON travel_routes USING GIN ((categories->'event'));

-- Комментарии для документации
COMMENT ON COLUMN map_markers.categories IS 'JSON объект с категориями: {"personal": boolean, "post": boolean, "blog": boolean, "event": boolean}';
COMMENT ON COLUMN travel_routes.categories IS 'JSON объект с категориями: {"personal": boolean, "post": boolean, "blog": boolean, "event": boolean}';
