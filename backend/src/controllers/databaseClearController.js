import { pool } from '../config/postgres.js';

/**
 * Контроллер для очистки базы данных
 * Удаляет все данные кроме настроек системы (system_settings и email_settings)
 */
export default class DatabaseClearController {
  /**
   * Очистить базу данных
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async clearDatabase(req, res) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      console.log('🗑️ Начинаем очистку базы данных:', {
        adminId: req.user?.id,
        adminEmail: req.user?.email,
        timestamp: new Date().toISOString()
      });

      // Список таблиц для очистки в правильном порядке (учитывая внешние ключи)
      const tablesToClear = [
        'user_activity_logs',
        'user_sessions', 
        'notifications',
        'user_notification_settings',
        'files',
        'competition_draws',
        'tickets',
        'transactions',
        'competitions',
        'organization_users',
        'organizations',
        'users',
        'admins'
      ];

      let clearedTables = [];
      let totalRecordsDeleted = 0;

      // Очищаем таблицы в правильном порядке (от зависимых к независимым)
      // чтобы избежать нарушения внешних ключей
      const orderedTablesToClear = [
        'user_activity_logs',
        'user_sessions', 
        'user_notification_settings',
        'notifications',
        'transactions',
        'tickets',
        'competitions',
        'users',
        'organizations',
        'files'
      ];

      // Очищаем каждую таблицу в правильном порядке
      for (const table of orderedTablesToClear) {
        try {
          const countResult = await client.query(`SELECT COUNT(*) as count FROM ${table}`);
          const recordCount = parseInt(countResult.rows[0].count);
          
          if (recordCount > 0) {
            // Используем TRUNCATE CASCADE для безопасного удаления с зависимостями
            await client.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE`);
            clearedTables.push({ table, records: recordCount });
            totalRecordsDeleted += recordCount;
            console.log(`✅ Очищена таблица ${table}: ${recordCount} записей удалено`);
          } else {
            console.log(`ℹ️ Таблица ${table} уже пуста`);
          }
        } catch (error) {
          console.warn(`⚠️ Ошибка при очистке таблицы ${table}:`, error.message);
          // Продолжаем с другими таблицами
        }
      }

      // TRUNCATE с RESTART IDENTITY автоматически сбрасывает счетчики автоинкремента

      await client.query('COMMIT');

      console.log('✅ База данных успешно очищена:', {
        clearedTables,
        totalRecordsDeleted,
        adminId: req.user?.id,
        adminEmail: req.user?.email,
        timestamp: new Date().toISOString()
      });

      res.status(200).json({
        success: true,
        message: 'База данных успешно очищена',
        data: {
          clearedTables,
          totalRecordsDeleted,
          preservedTables: ['system_settings', 'email_settings'],
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      
      console.error('❌ Ошибка при очистке базы данных:', {
        error: error.message,
        stack: error.stack,
        adminId: req.user?.id,
        adminEmail: req.user?.email
      });

      res.status(500).json({
        success: false,
        message: 'Ошибка при очистке базы данных',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Внутренняя ошибка сервера'
      });
    } finally {
      client.release();
    }
  }

  /**
   * Получить информацию о состоянии базы данных
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getDatabaseInfo(req, res) {
    try {
      const tables = [
        'users', 'organizations', 'organization_users', 'admins',
        'competitions', 'tickets', 'transactions', 'competition_draws',
        'notifications', 'user_notification_settings', 'user_sessions',
        'user_activity_logs', 'files', 'system_settings', 'email_settings'
      ];

      const tableInfo = [];
      let totalRecords = 0;

      for (const table of tables) {
        try {
          const result = await pool.query(`SELECT COUNT(*) as count FROM ${table}`);
          const count = parseInt(result.rows[0].count);
          tableInfo.push({ table, records: count });
          totalRecords += count;
        } catch (error) {
          tableInfo.push({ table, records: 0, error: error.message });
        }
      }

      res.status(200).json({
        success: true,
        data: {
          tables: tableInfo,
          totalRecords,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Ошибка при получении информации о базе данных:', error);
      
      res.status(500).json({
        success: false,
        message: 'Ошибка при получении информации о базе данных',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Внутренняя ошибка сервера'
      });
    }
  }
}