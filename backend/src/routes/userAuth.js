import express from 'express';
import {
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  logout,
  socialAuth,
  completeProfile,
  getProfile,
  updateProfile,
  refreshToken
} from '../controllers/userAuthController.js';
import { authenticateUser } from '../middleware/userAuth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';
import { dataIntegrityMiddleware } from '../middleware/dataIntegrity.js';

const router = express.Router();

// Public routes (no authentication required)
// Temporarily disabled rate limiting for testing
router.post('/register', ...dataIntegrityMiddleware, register); // Rate limiting disabled for testing
router.post('/login', ...dataIntegrityMiddleware, login); // Rate limiting disabled for testing
router.post('/social', rateLimiter(10, 15), ...dataIntegrityMiddleware, socialAuth); // Social authentication
router.post('/verify-email', rateLimiter(10, 15), verifyEmail);
router.post('/resend-verification', rateLimiter(10, 15), resendVerification);
router.post('/forgot-password', rateLimiter(10, 15), forgotPassword); // Increased for development
router.post('/reset-password', rateLimiter(10, 15), resetPassword);
router.post('/refresh-token', rateLimiter(10, 15), refreshToken);

// Protected routes (authentication required)
router.get('/me', authenticateUser, ...dataIntegrityMiddleware, getCurrentUser);
router.get('/profile', authenticateUser, ...dataIntegrityMiddleware, (req, res, next) => {
  console.log('🔍 Profile route hit');
  getProfile(req, res, next);
});
router.put('/profile', authenticateUser, rateLimiter(10, 15), ...dataIntegrityMiddleware, updateProfile);
router.post('/logout', authenticateUser, logout);
router.post('/complete-profile', authenticateUser, completeProfile);

export default router;
