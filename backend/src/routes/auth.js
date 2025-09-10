import express from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail,
  verifyPhone,
  resendVerification,
  refreshToken,
  getMe,
  updateProfile
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Validation rules
const registerValidation = [
  body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be between 2-50 characters'),
  body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be between 2-50 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('phone').matches(/^\+962[0-9]{9}$/).withMessage('Please enter a valid Jordanian phone number'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('dateOfBirth').isISO8601().withMessage('Please enter a valid date of birth'),
  body('nationalId').matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit National ID'),
  body('address.city').isIn(['Amman', 'Irbid', 'Zarqa', 'Aqaba', 'Salt', 'Madaba', 'Karak', 'Tafilah', 'Mafraq', 'Jerash', 'Ajloun', 'Maan']).withMessage('Please select a valid city')
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required')
];

// Public routes
router.post('/register', registerValidation, validate, register);
router.post('/login', loginValidation, validate, login);
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email')
], validate, forgotPassword);
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], validate, resetPassword);
router.post('/verify-email', [
  body('token').notEmpty().withMessage('Verification token is required')
], validate, verifyEmail);
router.post('/verify-phone', [
  body('token').notEmpty().withMessage('Verification token is required')
], verifyPhone);
router.post('/resend-verification', [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('type').isIn(['email', 'phone']).withMessage('Type must be email or phone')
], resendVerification);
router.post('/refresh-token', [
  body('refreshToken').notEmpty().withMessage('Refresh token is required')
], refreshToken);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, [
  body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
  body('phone').optional().matches(/^\+962[0-9]{9}$/),
  body('address.city').optional().isIn(['Amman', 'Irbid', 'Zarqa', 'Aqaba', 'Salt', 'Madaba', 'Karak', 'Tafilah', 'Mafraq', 'Jerash', 'Ajloun', 'Maan'])
], updateProfile);
router.post('/logout', protect, logout);

export default router;
