import express from 'express';
import {
  loginOrgUser,
  getOrgMe,
  logoutOrgUser,
  refreshOrgToken,
  getOrgSettings,
  updateOrgSettings,
  forgotPassword,
  resetPassword
} from '../controllers/orgAuthController.js';
import { protectOrg } from '../middleware/orgAuth.js';

const router = express.Router();

// Public routes
router.post('/login', loginOrgUser);
router.post('/refresh', refreshOrgToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected routes
router.get('/me', protectOrg, getOrgMe);
router.get('/settings', protectOrg, getOrgSettings);
router.put('/settings', protectOrg, updateOrgSettings);
router.post('/logout', protectOrg, logoutOrgUser);

export default router;
