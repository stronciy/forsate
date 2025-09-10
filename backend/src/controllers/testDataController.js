import bcrypt from 'bcrypt';
import { pool } from '../config/postgres.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Создание 4 тестовых компаний
 */
async function createTestCompanies(client) {
  const companies = [];
  const hashedPassword = await bcrypt.hash('test1234', 10);
  
  for (let i = 1; i <= 4; i++) {
    const email = `stronciy+00${i}@gmail.com`;
    const companyName = `Test Company ${i}`;
    
    // Проверяем, существует ли уже такая компания
    const existing = await client.query(
      'SELECT id FROM organizations WHERE email = $1',
      [email]
    );
    
    if (existing.rows.length > 0) {
      console.log(`Компания с email ${email} уже существует, пропускаем`);
      companies.push({ id: existing.rows[0].id, email, name: companyName });
      continue;
    }
    
    const organizationId = uuidv4();
    
    // Создаем организацию
    await client.query(
      `INSERT INTO organizations (
        id, name, email, password_hash, phone, address, 
        first_name, family_name, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active', NOW(), NOW())`,
      [
        organizationId,
        companyName,
        email,
        hashedPassword,
        `+1234567890${i}`,
        `Test Address ${i}, Test City`,
        `Contact`,
        `Person ${i}`,
      ]
    );
    
    companies.push({ id: organizationId, email, name: companyName });
  }
  
  return companies;
}

/**
 * Создание розыгрышей для компаний
 */
async function createTestCompetitions(client, companies) {
  const competitions = [];
  const prizes = [
    {
      en: { name: 'Luxury Car', description: 'Premium luxury automobile' },
      ar: { name: 'سيارة فاخرة', description: 'سيارة فاخرة متميزة' }
    },
    {
      en: { name: 'Luxury Apartment', description: 'Modern luxury apartment' },
      ar: { name: 'شقة فاخرة', description: 'شقة فاخرة حديثة' }
    }
  ];
  
  const currentDate = new Date();
  const endDate = new Date();
  endDate.setDate(currentDate.getDate() + 7);
  
  for (const company of companies) {
    for (let i = 1; i <= 2; i++) {
      const prize = prizes[Math.floor(Math.random() * prizes.length)];
      const ticketCount = Math.floor(Math.random() * 91) + 10; // 10-100
      const ticketPrice = Math.floor(Math.random() * 401) + 100; // 100-500
      
      const competitionId = uuidv4();
      
      // Создаем основную запись конкурса
        const drawDate = new Date(endDate.getTime() + 24 * 60 * 60 * 1000); // +1 день после окончания
        
        await client.query(
          `INSERT INTO competitions (
            id, organization_id, title, title_ar, description, description_ar,
            prize_title, prize_title_ar, prize_value, ticket_price, max_tickets, 
            start_date, end_date, draw_date, status, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'active', NOW(), NOW())`,
          [
            competitionId,
            company.id,
            `${prize.en.name} Competition ${i}`,
            `${prize.ar.name} مسابقة ${i}`,
            `Win a ${prize.en.description} in this exciting competition!`,
            `اربح ${prize.ar.description} في هذه المسابقة المثيرة!`,
            prize.en.name,
            prize.ar.name,
            Math.floor(Math.random() * 50000) + 10000, // prize_value
            ticketPrice,
            ticketCount,
            currentDate.toISOString().slice(0, 19).replace('T', ' '),
            endDate.toISOString().slice(0, 19).replace('T', ' '),
            drawDate.toISOString().slice(0, 19).replace('T', ' ')
          ]
        );
      
      competitions.push({
        id: competitionId,
        organizationId: company.id,
        title: prize.en.name,
        ticketPrice,
        totalTickets: ticketCount
      });
    }
  }
  
  return competitions;
}

/**
 * Создание 10 тестовых пользователей
 */
async function createTestUsers(client) {
  const users = [];
  const hashedPassword = await bcrypt.hash('test1234', 10);
  
  for (let i = 1; i <= 10; i++) {
    const email = `testuser${i}@example.com`;
    const firstName = `Test${i}`;
    const lastName = `User${i}`;
    
    // Проверяем, существует ли уже такой пользователь
    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    
    if (existing.rows.length > 0) {
      console.log(`Пользователь с email ${email} уже существует, пропускаем`);
      users.push({ id: existing.rows[0].id, email, firstName, lastName });
      continue;
    }
    
    const userId = uuidv4();
    
    // Создаем пользователя
    await client.query(
      `INSERT INTO users (
        id, first_name, last_name, email, password_hash, 
        phone, date_of_birth, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', NOW(), NOW())`,
      [
        userId,
        firstName,
        lastName,
        email,
        hashedPassword,
        `+1234567${String(i).padStart(3, '0')}`,
        new Date(1990 + Math.floor(Math.random() * 20), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().slice(0, 10)
      ]
    );
    
    users.push({ id: userId, email, firstName, lastName });
  }
  
  return users;
}

/**
 * Контроллер для генерации тестовых данных
 */
class TestDataController {
  /**
   * Генерация всех тестовых данных
   */
  async generateTestData(req, res) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      console.log('Начинаем генерацию тестовых данных...');
      
      // 1. Создание тестовых компаний
      const companies = await createTestCompanies(client);
      console.log(`Создано ${companies.length} компаний`);
      
      // 2. Создание розыгрышей для каждой компании
      const competitions = await createTestCompetitions(client, companies);
      console.log(`Создано ${competitions.length} розыгрышей`);
      
      // 3. Создание тестовых пользователей
      const users = await createTestUsers(client);
      console.log(`Создано ${users.length} пользователей`);
      
      await client.query('COMMIT');
      
      res.json({
        success: true,
        message: 'Тестовые данные успешно созданы',
        data: {
          companies: companies.length,
          competitions: competitions.length,
          users: users.length
        }
      });
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Ошибка при генерации тестовых данных:', error);
      res.status(500).json({
        success: false,
        message: 'Ошибка при генерации тестовых данных',
        error: error.message
      });
    } finally {
      client.release();
    }
  }

  
  /**
   * Очистка всех тестовых данных
   */
  async clearTestData(req, res) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Удаляем тестовые данные в правильном порядке (учитывая внешние ключи)
      
      // 1. Удаляем билеты тестовых пользователей
      await client.query(
        `DELETE FROM tickets 
         WHERE user_id IN (
           SELECT id FROM users 
           WHERE email LIKE 'stronciy+%@gmail.com'
         )`
      );
      
      // 2. Удаляем розыгрыши тестовых компаний
      await client.query(
        `DELETE FROM competitions 
         WHERE organization_id IN (
           SELECT id FROM organizations 
           WHERE email LIKE 'stronciy+%@gmail.com'
         )`
      );
      
      // 3. Удаляем тестовые компании
      await client.query(
        "DELETE FROM organizations WHERE email LIKE 'stronciy+%@gmail.com'"
      );
      
      // 4. Удаляем тестовых пользователей
      await client.query(
        "DELETE FROM users WHERE email LIKE 'stronciy+%@gmail.com'"
      );
      
      await client.query('COMMIT');
      
      res.json({
        success: true,
        message: 'Тестовые данные успешно удалены'
      });
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Ошибка при удалении тестовых данных:', error);
      res.status(500).json({
        success: false,
        message: 'Ошибка при удалении тестовых данных',
        error: error.message
      });
    } finally {
      client.release();
    }
  }
}

export default new TestDataController();