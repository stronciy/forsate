import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root
if (process.env.NODE_ENV === 'production') {
  dotenv.config({ path: path.join(process.cwd(), '.env.production') });
} else {
  dotenv.config({ path: path.join(process.cwd(), '.env') });
}

// Конфигурация подключения к PostgreSQL
const dbConfig = {
  user: process.env.DB_USER || 'dream_draw_user',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'dream_draw',
  password: process.env.DB_PASSWORD || 'forsate_secure_password_2024',
  port: parseInt(process.env.DB_PORT) || 5432,

  // Настройки пула соединений
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,

  // SSL настройки - отключены для локального PostgreSQL
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
};

// Создание пула соединений
let pool = new Pool(dbConfig);

// Функция для пересоздания пула соединений
const recreatePool = async () => {
  try {
    console.log('🔄 Recreating database connection pool...');
    await pool.end();
    pool = new Pool(dbConfig);
    console.log('✅ Database connection pool recreated');
    return true;
  } catch (error) {
    console.error('❌ Error recreating pool:', error.message);
    return false;
  }
};

// Функция для выполнения запросов
const query = async (text, params) => {
  try {
    const result = await pool.query(text, params);
    return result;
  } catch (error) {
    console.error('❌ Database query error:', error.message);
    throw error;
  }
};

// Функция для проверки подключения к базе данных
const testConnection = async () => {
  try {
    console.log('🔌 Testing PostgreSQL connection...');
    console.log('📋 Connection config:', {
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database,
      user: dbConfig.user,
      ssl: dbConfig.ssl
    });

    const result = await query('SELECT NOW() as current_time, version() as version');
    console.log('✅ PostgreSQL connection successful');
    console.log('📅 Current time:', result.rows[0].current_time);
    console.log('🗄️ PostgreSQL version:', result.rows[0].version.split(' ')[0], result.rows[0].version.split(' ')[1]);
    return true;
  } catch (error) {
    console.error('❌ PostgreSQL connection failed:', error.message);
    console.error('🔧 Connection details:', {
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database,
      user: dbConfig.user,
      ssl: dbConfig.ssl
    });
    return false;
  }
};

// Legacy function for compatibility
const connectDB = async () => {
  const connected = await testConnection();
  if (connected) {
    console.log('✅ PostgreSQL database connected successfully');
  }
  return connected;
};

export { pool, query, testConnection, connectDB, recreatePool };
export default connectDB;