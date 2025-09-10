-- Создание таблицы winners для хранения информации о победителях

CREATE TABLE IF NOT EXISTS winners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    prize_amount DECIMAL(10,2),
    prize_claimed BOOLEAN DEFAULT FALSE,
    prize_claimed_at TIMESTAMP,
    notification_sent BOOLEAN DEFAULT FALSE,
    notification_sent_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Индексы для оптимизации
    CONSTRAINT unique_competition_winner UNIQUE(competition_id),
    CONSTRAINT unique_ticket_winner UNIQUE(ticket_id)
);

-- Индексы
CREATE INDEX IF NOT EXISTS idx_winners_user_id ON winners(user_id);
CREATE INDEX IF NOT EXISTS idx_winners_competition_id ON winners(competition_id);
CREATE INDEX IF NOT EXISTS idx_winners_created_at ON winners(created_at);

-- Комментарии
COMMENT ON TABLE winners IS 'Таблица победителей розыгрышей';
COMMENT ON COLUMN winners.user_id IS 'ID пользователя-победителя';
COMMENT ON COLUMN winners.competition_id IS 'ID розыгрыша';
COMMENT ON COLUMN winners.ticket_id IS 'ID выигравшего билета';
COMMENT ON COLUMN winners.prize_amount IS 'Сумма приза (если применимо)';
COMMENT ON COLUMN winners.prize_claimed IS 'Получен ли приз';
COMMENT ON COLUMN winners.notification_sent IS 'Отправлено ли уведомление о выигрыше';