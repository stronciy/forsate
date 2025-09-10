-- Схема базы данных для лотерейной платформы
-- PostgreSQL

-- Расширения
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Типы данных
CREATE TYPE user_status AS ENUM ('active', 'blocked', 'pending_verification');
CREATE TYPE organization_status AS ENUM ('active', 'blocked', 'pending_approval');
CREATE TYPE competition_status AS ENUM ('draft', 'active', 'completed', 'cancelled');
CREATE TYPE ticket_status AS ENUM ('available', 'purchased', 'winner', 'refunded');
CREATE TYPE transaction_status AS ENUM ('pending', 'completed', 'failed', 'cancelled', 'refunded');
CREATE TYPE transaction_type AS ENUM ('ticket_purchase', 'refund', 'prize_payout', 'commission');
CREATE TYPE notification_type AS ENUM ('email', 'sms', 'push', 'in_app');
CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'failed');

-- Таблица пользователей
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password_hash VARCHAR(255),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    date_of_birth DATE,
    avatar_url VARCHAR(500),
    avatar_approved BOOLEAN DEFAULT FALSE,
    status user_status DEFAULT 'pending_verification',
    email_verified BOOLEAN DEFAULT FALSE,
    phone_verified BOOLEAN DEFAULT FALSE,
    kyc_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    profile_complete BOOLEAN DEFAULT FALSE,
    gender VARCHAR(20),
    social_provider VARCHAR(50),
    social_provider_id TEXT,
    last_login TIMESTAMP,
    login_attempts INTEGER DEFAULT 0,
    blocked_until TIMESTAMP,
    email_verification_token VARCHAR(255),
    email_verification_expires TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица организаций (банки, юр.лица)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(255),
    registration_number VARCHAR(100),
    tax_id VARCHAR(100),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    website VARCHAR(255),
    logo_url VARCHAR(500),
    address TEXT,
    description TEXT,
    status organization_status DEFAULT 'pending_approval',
    commission_rate DECIMAL(5,4) DEFAULT 0.10, -- 10% комиссия по умолчанию
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица пользователей организаций
CREATE TABLE organization_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'manager', -- manager, admin
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица администраторов
CREATE TABLE admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'admin', -- admin, super_admin
    permissions JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица конкурсов
CREATE TABLE competitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    prize_title VARCHAR(255) NOT NULL,
    prize_description TEXT,
    prize_value DECIMAL(12,2) NOT NULL,
    prize_images JSONB DEFAULT '[]', -- массив URL изображений
    prize_documents JSONB DEFAULT '[]', -- документы на приз
    ticket_price DECIMAL(10,2) NOT NULL,
    max_tickets INTEGER NOT NULL,
    sold_tickets INTEGER DEFAULT 0,
    min_tickets INTEGER DEFAULT 1, -- минимум билетов для проведения
    status competition_status DEFAULT 'draft',
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    draw_date TIMESTAMP NOT NULL,
    youtube_stream_url VARCHAR(500),
    youtube_stream_id VARCHAR(100),
    winner_ticket_id UUID,
    winner_announced_at TIMESTAMP,
    terms_conditions TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT check_dates CHECK (start_date < end_date AND end_date <= draw_date),
    CONSTRAINT check_tickets CHECK (max_tickets > 0 AND min_tickets > 0 AND min_tickets <= max_tickets)
);

-- Таблица билетов
CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ticket_number VARCHAR(50) NOT NULL,
    purchase_price DECIMAL(10,2) NOT NULL,
    status ticket_status DEFAULT 'purchased',
    transaction_id UUID,
    purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(competition_id, ticket_number)
);

-- Таблица транзакций
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    competition_id UUID REFERENCES competitions(id) ON DELETE SET NULL,
    type transaction_type NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'JOD',
    status transaction_status DEFAULT 'pending',
    payment_method VARCHAR(50),
    payment_provider VARCHAR(50),
    provider_transaction_id VARCHAR(255),
    provider_response JSONB,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица истории розыгрышей
CREATE TABLE competition_draws (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    winner_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    winner_ticket_id UUID REFERENCES tickets(id) ON DELETE SET NULL,
    total_participants INTEGER NOT NULL,
    total_tickets INTEGER NOT NULL,
    total_revenue DECIMAL(12,2) NOT NULL,
    draw_algorithm VARCHAR(100) NOT NULL, -- алгоритм розыгрыша
    draw_seed VARCHAR(255), -- зерно для ГСЧ
    draw_proof JSONB, -- доказательство честности
    youtube_recording_url VARCHAR(500),
    conducted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(competition_id) -- один розыгрыш на конкурс
);

-- Таблица уведомлений
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    status notification_status DEFAULT 'pending',
    recipient VARCHAR(255), -- email или телефон
    sent_at TIMESTAMP,
    error_message TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица настроек уведомлений пользователей
CREATE TABLE user_notification_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email_competition_start BOOLEAN DEFAULT TRUE,
    email_competition_end BOOLEAN DEFAULT TRUE,
    email_draw_result BOOLEAN DEFAULT TRUE,
    email_winner_notification BOOLEAN DEFAULT TRUE,
    sms_competition_start BOOLEAN DEFAULT FALSE,
    sms_competition_end BOOLEAN DEFAULT FALSE,
    sms_draw_result BOOLEAN DEFAULT TRUE,
    sms_winner_notification BOOLEAN DEFAULT TRUE,
    push_competition_start BOOLEAN DEFAULT TRUE,
    push_competition_end BOOLEAN DEFAULT TRUE,
    push_draw_result BOOLEAN DEFAULT TRUE,
    push_winner_notification BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(user_id)
);

-- Таблица сессий
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    admin_id UUID REFERENCES admins(id) ON DELETE CASCADE,
    organization_user_id UUID REFERENCES organization_users(id) ON DELETE CASCADE,
    refresh_token VARCHAR(255) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_user_type CHECK (
        (user_id IS NOT NULL AND admin_id IS NULL AND organization_user_id IS NULL) OR
        (user_id IS NULL AND admin_id IS NOT NULL AND organization_user_id IS NULL) OR
        (user_id IS NULL AND admin_id IS NULL AND organization_user_id IS NOT NULL)
    )
);

-- Таблица логов действий пользователей
CREATE TABLE user_activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    admin_id UUID REFERENCES admins(id) ON DELETE SET NULL,
    organization_user_id UUID REFERENCES organization_users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    ip_address INET,
    user_agent TEXT,
    details JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица настроек системы
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица файлов
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    uploaded_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    uploaded_by_admin_id UUID REFERENCES admins(id) ON DELETE SET NULL,
    uploaded_by_org_user_id UUID REFERENCES organization_users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для оптимизации
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);

CREATE INDEX idx_organizations_status ON organizations(status);
CREATE INDEX idx_organizations_created_at ON organizations(created_at);

CREATE INDEX idx_competitions_organization_id ON competitions(organization_id);
CREATE INDEX idx_competitions_status ON competitions(status);
CREATE INDEX idx_competitions_start_date ON competitions(start_date);
CREATE INDEX idx_competitions_end_date ON competitions(end_date);
CREATE INDEX idx_competitions_draw_date ON competitions(draw_date);

CREATE INDEX idx_tickets_competition_id ON tickets(competition_id);
CREATE INDEX idx_tickets_user_id ON tickets(user_id);
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_tickets_purchased_at ON tickets(purchased_at);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_organization_id ON transactions(organization_id);
CREATE INDEX idx_transactions_competition_id ON transactions(competition_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_admin_id ON user_sessions(admin_id);
CREATE INDEX idx_user_sessions_organization_user_id ON user_sessions(organization_user_id);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);

CREATE INDEX idx_user_activity_logs_user_id ON user_activity_logs(user_id);
CREATE INDEX idx_user_activity_logs_action ON user_activity_logs(action);
CREATE INDEX idx_user_activity_logs_created_at ON user_activity_logs(created_at);

-- Триггеры для обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organization_users_updated_at BEFORE UPDATE ON organization_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admins_updated_at BEFORE UPDATE ON admins
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_competitions_updated_at BEFORE UPDATE ON competitions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_notification_settings_updated_at BEFORE UPDATE ON user_notification_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Триггер для обновления количества проданных билетов
CREATE OR REPLACE FUNCTION update_competition_sold_tickets()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE competitions
        SET sold_tickets = sold_tickets + 1
        WHERE id = NEW.competition_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE competitions
        SET sold_tickets = sold_tickets - 1
        WHERE id = OLD.competition_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_competition_sold_tickets_trigger
    AFTER INSERT OR DELETE ON tickets
    FOR EACH ROW EXECUTE FUNCTION update_competition_sold_tickets();

-- Функция для генерации номера билета
CREATE OR REPLACE FUNCTION generate_ticket_number(competition_uuid UUID)
RETURNS VARCHAR AS $$
DECLARE
    competition_prefix VARCHAR(10);
    next_number INTEGER;
    ticket_number VARCHAR(50);
BEGIN
    -- Получаем префикс конкурса (первые 6 символов UUID без дефисов)
    SELECT UPPER(REPLACE(SUBSTRING(id::text, 1, 8), '-', '')) INTO competition_prefix
    FROM competitions WHERE id = competition_uuid;

    -- Получаем следующий номер билета для этого конкурса
    SELECT COALESCE(MAX(CAST(SUBSTRING(ticket_number FROM '[0-9]+$') AS INTEGER)), 0) + 1
    INTO next_number
    FROM tickets
    WHERE competition_id = competition_uuid;

    -- Формируем номер билета
    ticket_number := competition_prefix || '-' || LPAD(next_number::text, 6, '0');

    RETURN ticket_number;
END;
$$ LANGUAGE plpgsql;

-- Триггер для автоматической генерации номера билета
CREATE OR REPLACE FUNCTION auto_generate_ticket_number()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.ticket_number IS NULL OR NEW.ticket_number = '' THEN
        NEW.ticket_number := generate_ticket_number(NEW.competition_id);
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER auto_generate_ticket_number_trigger
    BEFORE INSERT ON tickets
    FOR EACH ROW EXECUTE FUNCTION auto_generate_ticket_number();

-- Начальные данные
INSERT INTO system_settings (key, value, description, is_public) VALUES
('platform_name', 'Jordan Chance Hub', 'Название платформы', TRUE),
('platform_description', 'Платформа для проведения честных лотерей в Иордании', 'Описание платформы', TRUE),
('support_email', 'support@dreamdraw.jo', 'Email поддержки', TRUE),
('min_ticket_price', '5.00', 'Минимальная цена билета', FALSE),
('max_ticket_price', '1000.00', 'Максимальная цена билета', FALSE),
('default_commission_rate', '0.10', 'Комиссия платформы по умолчанию', FALSE),
('max_tickets_per_user', '100', 'Максимальное количество билетов на пользователя', FALSE),
('kyc_required', 'true', 'Требуется ли KYC верификация', FALSE),
('email_verification_required', 'true', 'Требуется ли верификация email', FALSE),
('phone_verification_required', 'false', 'Требуется ли верификация телефона', FALSE);

-- Создание суперадмина по умолчанию
INSERT INTO admins (email, password_hash, first_name, last_name, role) VALUES
('admin@dreamdraw.jo', crypt('admin123', gen_salt('bf')), 'Super', 'Admin', 'super_admin');
