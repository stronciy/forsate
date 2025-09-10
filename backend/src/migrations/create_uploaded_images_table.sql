-- Создание таблицы для загруженных изображений и документов
CREATE TABLE uploaded_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT,
    file_type VARCHAR(20) NOT NULL DEFAULT 'image', -- 'image' или 'document'
    image_urls JSONB DEFAULT '{}', -- URLs для различных размеров изображений
    file_path VARCHAR(500), -- путь к файлу для документов
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для оптимизации
CREATE INDEX idx_uploaded_images_competition_id ON uploaded_images(competition_id);
CREATE INDEX idx_uploaded_images_file_type ON uploaded_images(file_type);
CREATE INDEX idx_uploaded_images_created_at ON uploaded_images(created_at);

-- Триггер для обновления updated_at
CREATE TRIGGER update_uploaded_images_updated_at BEFORE UPDATE ON uploaded_images
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Ограничение на тип файла
ALTER TABLE uploaded_images ADD CONSTRAINT check_file_type 
    CHECK (file_type IN ('image', 'document'));