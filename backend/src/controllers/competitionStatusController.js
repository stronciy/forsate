import { pool } from '../config/postgres.js';
import { v4 as uuidv4 } from 'uuid';
import competitionNotificationService from '../services/competitionNotificationService.js';

/**
 * Контроллер для управления статусами розыгрышей
 */
class CompetitionStatusController {

    /**
     * Ручной переход в статус "в процессе розыгрыша" (under_draw)
     * Доступен администраторам сайта и организации
     */
    async setUnderDraw(req, res) {
        const client = await pool.connect();
        try {
            const { competitionId } = req.params;
            const userId = req.admin ? req.admin.id : req.user.id;
            const userRole = req.admin ? req.admin.role : req.user.role;
            const organizationId = req.admin ? req.admin.organization_id : req.user.organizationId;
            const isSiteAdmin = req.user && req.user.isSiteAdmin;

            await client.query('BEGIN');

            // Получаем информацию о розыгрыше
            const competitionResult = await client.query(
                'SELECT * FROM competitions WHERE id = $1',
                [competitionId]
            );

            if (competitionResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Розыгрыш не найден' });
            }

            const competition = competitionResult.rows[0];

            // Проверка прав доступа
            if (isSiteAdmin || userRole === 'admin' || userRole === 'super_admin' || userRole === 'site_admin') {
                // Системный администратор может изменять любые розыгрыши
            } else if ((userRole === 'organization_admin' || userRole === 'admin' || userRole === 'manager') && 
                       organizationId && competition.organization_id === organizationId) {
                // Администратор/менеджер организации может изменять только розыгрыши своей организации
            } else {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Недостаточно прав для изменения статуса' });
            }

            // Проверка текущего статуса
            if (competition.status !== 'active') {
                await client.query('ROLLBACK');
                return res.status(400).json({ 
                    error: 'Переход в статус "в процессе розыгрыша" возможен только из статуса "активный"' 
                });
            }

            // Устанавливаем дату розыгрыша на завтра в то же время
            const drawTime = new Date(competition.draw_date).toTimeString().split(' ')[0];
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const newDrawDate = new Date(`${tomorrow.toISOString().split('T')[0]}T${drawTime}`);
            
            // Устанавливаем end_date на несколько минут до draw_date
            const newEndDate = new Date(newDrawDate);
            newEndDate.setMinutes(newEndDate.getMinutes() - 1);
            
            // Устанавливаем start_date на сегодня, чтобы соблюсти constraint start_date < end_date
            const newStartDate = new Date();
            newStartDate.setHours(0, 0, 0, 0); // Начало сегодняшнего дня

            // Обновляем статус, start_date, end_date и draw_date
            await client.query(
                `UPDATE competitions 
                 SET status = 'under_draw', 
                     start_date = $1,
                     end_date = $2,
                     draw_date = $3, 
                     updated_at = CURRENT_TIMESTAMP 
                 WHERE id = $4`,
                [newStartDate, newEndDate, newDrawDate, competitionId]
            );

            // Логируем действие только для системных администраторов (исключая demo-token)
            if (userRole === 'admin' && userId !== '550e8400-e29b-41d4-a716-446655440000') {
                await client.query(
                    `INSERT INTO admin_actions (id, admin_id, action_type, target_type, target_id, details)
                     VALUES ($1, $2, 'status_change', 'competition', $3, $4)`,
                    [
                        uuidv4(),
                        userId,
                        competitionId,
                        JSON.stringify({
                            from_status: competition.status,
                            to_status: 'under_draw',
                            manual_trigger: true
                        })
                    ]
                );
            }
            // Для organization_admin пользователей логирование пропускаем

            await client.query('COMMIT');

            res.json({
                success: true,
                message: 'Статус розыгрыша изменен на "в процессе розыгрыша"',
                competition: {
                    id: competitionId,
                    status: 'under_draw',
                    draw_date: newDrawDate,
                    end_date: newEndDate
                }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            console.error('Ошибка при изменении статуса на under_draw:', error);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        } finally {
            client.release();
        }
    }

    /**
     * Переход в статус "Трансляция" (live)
     * Доступен только из статуса "ожидание трансляции" (under_draw)
     */
    async setLive(req, res) {
        const client = await pool.connect();
        try {
            const { competitionId } = req.params;
            const { youtubeStreamUrl, streamDateTime } = req.body;
            const userId = req.admin ? req.admin.id : req.user.id;
            const userRole = req.admin ? req.admin.role : req.user.role;
            const organizationId = req.admin ? req.admin.organization_id : req.user.organizationId;
            const isSiteAdmin = req.user && req.user.isSiteAdmin;
            const adminEmail = req.admin ? req.admin.email : req.user.email;

            if (!youtubeStreamUrl) {
                return res.status(400).json({ error: 'URL YouTube трансляции обязателен' });
            }

            if (!streamDateTime) {
                return res.status(400).json({ error: 'Дата и время трансляции обязательны' });
            }

            await client.query('BEGIN');

            // Получаем информацию о розыгрыше
            const competitionResult = await client.query(
                'SELECT * FROM competitions WHERE id = $1',
                [competitionId]
            );

            if (competitionResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Розыгрыш не найден' });
            }

            const competition = competitionResult.rows[0];

            // Проверка прав доступа
            if (isSiteAdmin || userRole === 'admin' || userRole === 'super_admin' || userRole === 'site_admin') {
                // Системный администратор может изменять любые розыгрыши
            } else if ((userRole === 'organization_admin' || userRole === 'admin' || userRole === 'manager') && 
                       organizationId && competition.organization_id === organizationId) {
                // Администратор/менеджер организации может изменять только розыгрыши своей организации
            } else {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Недостаточно прав для изменения статуса' });
            }

            // Проверка текущего статуса
            if (competition.status !== 'under_draw') {
                await client.query('ROLLBACK');
                return res.status(400).json({ 
                    error: 'Переход в статус "трансляция" возможен только из статуса "ожидание трансляции"' 
                });
            }

            // Обновляем статус и добавляем URL трансляции и дату/время
            await client.query(
                `UPDATE competitions 
                 SET status = 'live', 
                     youtube_stream_url = $1,
                     stream_date_time = $2,
                     updated_at = CURRENT_TIMESTAMP 
                 WHERE id = $3`,
                [youtubeStreamUrl, streamDateTime, competitionId]
            );

            // Логируем действие администратора (только для системных администраторов, исключая demo)
            if (userRole === 'admin' && userId !== '550e8400-e29b-41d4-a716-446655440000') {
                await client.query(
                    `INSERT INTO admin_actions (id, admin_id, action_type, target_type, target_id, details)
                     VALUES ($1, $2, 'status_change', 'competition', $3, $4)`,
                    [
                        uuidv4(),
                        userId,
                        competitionId,
                        JSON.stringify({
                            from_status: competition.status,
                            to_status: 'live',
                            youtube_stream_url: youtubeStreamUrl
                        })
                    ]
                );
            }
            // Для organization_admin логирование пропускается

            await client.query('COMMIT');

            // Отправляем email уведомления всем покупателям билетов
            try {
                console.log('📧 Sending live stream notifications to ticket holders...');
                const notificationResult = await competitionNotificationService.sendLiveStreamNotification(
                    competitionId,
                    streamDateTime,
                    youtubeStreamUrl,
                    adminEmail
                );
                
                console.log('📧 Live stream notification result:', notificationResult);
            } catch (emailError) {
                console.error('❌ Failed to send live stream notifications:', emailError);
                // Не прерываем выполнение, если email не отправился
            }

            res.json({
                success: true,
                message: 'Розыгрыш переведен в режим трансляции',
                competition: {
                    id: competitionId,
                    status: 'live',
                    youtube_stream_url: youtubeStreamUrl,
                    stream_date_time: streamDateTime
                }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            console.error('Ошибка при переводе в режим трансляции:', error);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        } finally {
            client.release();
        }
    }

    /**
     * Завершение розыгрыша с указанием победителя
     */
    async completeCompetition(req, res) {
        const client = await pool.connect();
        try {
            const { competitionId } = req.params;
            const { winningTicketNumber } = req.body;
            const userId = req.admin ? req.admin.id : req.user.id;
            const userRole = req.admin ? req.admin.role : req.user.role;
            const organizationId = req.admin ? req.admin.organization_id : req.user.organizationId;
            const isSiteAdmin = req.user && req.user.isSiteAdmin;

            if (!winningTicketNumber) {
                return res.status(400).json({ error: 'Номер выигравшего билета обязателен' });
            }

            await client.query('BEGIN');

            // Получаем информацию о розыгрыше
            const competitionResult = await client.query(
                'SELECT * FROM competitions WHERE id = $1',
                [competitionId]
            );

            if (competitionResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Розыгрыш не найден' });
            }

            const competition = competitionResult.rows[0];

            // Проверка прав доступа
            if (isSiteAdmin || userRole === 'admin' || userRole === 'super_admin' || userRole === 'site_admin') {
                // Системный администратор может завершать любые розыгрыши
            } else if ((userRole === 'organization_admin' || userRole === 'admin' || userRole === 'manager') && 
                       organizationId && competition.organization_id === organizationId) {
                // Администратор/менеджер организации может завершать только розыгрыши своей организации
            } else {
                await client.query('ROLLBACK');
                return res.status(403).json({ error: 'Недостаточно прав для завершения розыгрыша' });
            }

            // Проверка текущего статуса
            if (competition.status !== 'live') {
                await client.query('ROLLBACK');
                return res.status(400).json({ 
                    error: 'Завершить розыгрыш можно только из статуса "трансляция"' 
                });
            }

            // Находим выигравший билет
            const ticketResult = await client.query(
                'SELECT * FROM tickets WHERE ticket_number = $1 AND competition_id = $2',
                [winningTicketNumber, competitionId]
            );

            if (ticketResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Билет с указанным номером не найден' });
            }

            const winningTicket = ticketResult.rows[0];

            // Обновляем статус выигравшего билета
            await client.query(
                `UPDATE tickets 
                 SET status = 'winner', 
                     updated_at = CURRENT_TIMESTAMP 
                 WHERE id = $1`,
                [winningTicket.id]
            );

            // Обновляем розыгрыш
            await client.query(
                `UPDATE competitions 
                 SET status = 'completed', 
                     winner_user_id = $1,
                     winning_ticket_id = $2,
                     draw_conducted_at = CURRENT_TIMESTAMP,
                     updated_at = CURRENT_TIMESTAMP 
                 WHERE id = $3`,
                [winningTicket.user_id, winningTicket.id, competitionId]
            );

            // Создаем запись в таблице winners
            await client.query(
                `INSERT INTO winners (id, user_id, competition_id, ticket_id, created_at)
                 VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)`,
                [uuidv4(), winningTicket.user_id, competitionId, winningTicket.id]
            );

            // Логируем действие администратора
            await client.query(
                `INSERT INTO admin_actions (id, admin_id, action_type, target_type, target_id, details)
                 VALUES ($1, $2, 'competition_complete', 'competition', $3, $4)`,
                [
                    uuidv4(),
                    userId,
                    competitionId,
                    JSON.stringify({
                        winning_ticket_number: winningTicketNumber,
                        winner_user_id: winningTicket.user_id
                    })
                ]
            );

            // Получаем информацию о победителе
            const winnerResult = await client.query(
                'SELECT first_name, last_name, email FROM users WHERE id = $1',
                [winningTicket.user_id]
            );

            await client.query('COMMIT');

            res.json({
                success: true,
                message: 'Розыгрыш успешно завершен',
                competition: {
                    id: competitionId,
                    status: 'completed',
                    winner: {
                        user_id: winningTicket.user_id,
                        username: `${winnerResult.rows[0]?.first_name || ''} ${winnerResult.rows[0]?.last_name || ''}`.trim(),
                        ticket_number: winningTicketNumber
                    }
                }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            console.error('Ошибка при завершении розыгрыша:', error);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        } finally {
            client.release();
        }
    }

    /**
     * Получение информации о статусе розыгрыша
     */
    async getCompetitionStatus(req, res) {
        try {
            const { competitionId } = req.params;

            const result = await pool.query(
                `SELECT c.id, c.title, c.status, c.draw_date, c.youtube_stream_url,
                        c.sold_tickets, c.max_tickets, c.winner_user_id, c.winning_ticket_id,
                        CONCAT(u.first_name, ' ', u.last_name) as winner_username,
                        t.ticket_number as winning_ticket_number
                 FROM competitions c
                 LEFT JOIN users u ON c.winner_user_id = u.id
                 LEFT JOIN tickets t ON c.winning_ticket_id = t.id
                 WHERE c.id = $1`,
                [competitionId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Розыгрыш не найден' });
            }

            const competition = result.rows[0];

            res.json({
                success: true,
                competition: {
                    id: competition.id,
                    title: competition.title,
                    status: competition.status,
                    draw_date: competition.draw_date,
                    youtube_stream_url: competition.youtube_stream_url,
                    sold_tickets: competition.sold_tickets,
                    max_tickets: competition.max_tickets,
                    is_sold_out: competition.sold_tickets >= competition.max_tickets,
                    winner: competition.winner_user_id ? {
                        user_id: competition.winner_user_id,
                        username: competition.winner_username,
                        ticket_number: competition.winning_ticket_number
                    } : null
                }
            });

        } catch (error) {
            console.error('Ошибка при получении статуса розыгрыша:', error);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        }
    }
}

export default new CompetitionStatusController();