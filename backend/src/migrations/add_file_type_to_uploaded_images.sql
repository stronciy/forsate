-- Добавление поля file_type к таблице uploaded_images
ALTER TABLE uploaded_images ADD COLUMN IF NOT EXISTS file_type VARCHAR(20) NOT NULL DEFAULT 'image';

-- Создание индекса для file_type
CREATE INDEX IF NOT EXISTS idx_uploaded_images_file_type ON uploaded_images(file_type);

-- Добавление ограничения на тип файла
ALTER TABLE uploaded_images DROP CONSTRAINT IF EXISTS check_file_type;
ALTER TABLE uploaded_images ADD CONSTRAINT check_file_type 
    CHECK (file_type IN ('image', 'document'));

-- Обновление существующих записей (все существующие файлы считаем изображениями)
UPDATE uploaded_images SET file_type = 'image' WHERE file_type IS NULL;