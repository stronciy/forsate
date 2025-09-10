import { body, query, param } from 'express-validator';

export const validateCreateCompetition = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Title must be between 3 and 255 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  
  body('prizeTitle')
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Prize title must be between 3 and 255 characters'),
  
  body('prizeDescription')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Prize description must not exceed 2000 characters'),
  
  body('prizeValue')
    .isFloat({ min: 0.01 })
    .withMessage('Prize value must be a positive number'),
  
  body('prizeImages')
    .optional()
    .isArray()
    .withMessage('Prize images must be an array'),
  
  // Prize images validation removed - handled by upload middleware
  
  body('ticketPrice')
    .isFloat({ min: 0.01 })
    .withMessage('Ticket price must be a positive number'),
  
  body('maxTickets')
    .isInt({ min: 1 })
    .withMessage('Max tickets must be a positive integer'),
  
  body('minTickets')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Min tickets must be a positive integer'),

  body('competitionType')
    .optional()
    .isIn(['cars', 'real_estate'])
    .withMessage('Competition type must be either cars or real_estate'),

  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  
  body('endDate')
    .isISO8601()
    .withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      const endDate = new Date(value);
      const startDate = new Date(req.body.startDate);
      if (endDate <= startDate) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),
  
  body('drawDate')
    .isISO8601()
    .withMessage('Draw date must be a valid date'),
  
  body('youtubeStreamUrl')
    .optional({ checkFalsy: true })
    .isURL()
    .withMessage('YouTube stream URL must be a valid URL')
    .custom((value) => {
      if (value) {
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        if (!youtubeRegex.test(value)) {
          throw new Error('YouTube stream URL must be a valid YouTube URL (youtube.com or youtu.be)');
        }
      }
      return true;
    }),
  
  body('termsConditions')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Terms and conditions must not exceed 5000 characters')
];

export const validateUpdateCompetition = [
  param('id')
    .isUUID()
    .withMessage('Invalid competition ID'),
  
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Title must be between 3 and 255 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  
  body('prizeTitle')
    .optional()
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Prize title must be between 3 and 255 characters'),
  
  body('prizeDescription')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Prize description must not exceed 2000 characters'),
  
  body('prizeValue')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Prize value must be a positive number'),
  
  body('prizeImages')
    .optional()
    .isArray()
    .withMessage('Prize images must be an array'),
  
  // Prize images validation removed - handled by upload middleware
  
  body('ticketPrice')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Ticket price must be a positive number'),
  
  body('maxTickets')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Max tickets must be a positive integer'),
  
  body('minTickets')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Min tickets must be a positive integer'),
  
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),
  
  body('drawDate')
    .optional()
    .isISO8601()
    .withMessage('Draw date must be a valid date'),
  
  body('youtubeStreamUrl')
    .optional({ checkFalsy: true })
    .isURL()
    .withMessage('YouTube stream URL must be a valid URL')
    .custom((value) => {
      if (value) {
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        if (!youtubeRegex.test(value)) {
          throw new Error('YouTube stream URL must be a valid YouTube URL (youtube.com or youtu.be)');
        }
      }
      return true;
    }),
  
  body('termsConditions')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Terms and conditions must not exceed 5000 characters'),
  
  body('status')
    .optional()
    .isIn(['draft', 'active', 'completed', 'cancelled'])
    .withMessage('Status must be one of: draft, active, completed, cancelled')
];

export const validateGetCompetitions = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('status')
    .optional()
    .isIn(['draft', 'active', 'completed', 'cancelled'])
    .withMessage('Status must be one of: draft, active, completed, cancelled'),

  query('competitionType')
    .optional()
    .isIn(['cars', 'real_estate'])
    .withMessage('Competition type must be either cars or real_estate'),

  query('sortBy')
    .optional()
    .isIn(['created_at', 'updated_at', 'title', 'start_date', 'end_date', 'draw_date', 'prize_value'])
    .withMessage('Invalid sort field'),
  
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

export const validateCompetitionId = [
  param('id')
    .isUUID()
    .withMessage('Invalid competition ID')
];
