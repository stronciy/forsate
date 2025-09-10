import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getProfile as getUserProfile,
  updateProfile as updateUserProfile,
  uploadAvatar,
  getPendingAvatars,
  moderateAvatar
} from '../controllers/userAuthController.js';
import { authenticateUser, requireEmailVerification } from '../middleware/userAuth.js';
import { authenticateToken } from '../middleware/auth.js'; // For admin routes
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Configure multer for avatar uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/avatars';
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, `avatar-${req.user.id}-${uniqueSuffix}${extension}`);
  }
});

// File filter for images only
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const lang = req.body.lang || req.query.lang || 'en';
    const error = new Error(
      lang === 'ar' 
        ? 'نوع الملف غير مدعوم. يرجى رفع صورة (JPEG, PNG, GIF, WebP)'
        : 'Unsupported file type. Please upload an image (JPEG, PNG, GIF, WebP)'
    );
    error.code = 'INVALID_FILE_TYPE';
    cb(error, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 1
  }
});

// Error handler for multer
const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const lang = req.body.lang || req.query.lang || 'en';
    
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' 
          ? 'حجم الملف كبير جداً. الحد الأقصى 10 ميجابايت'
          : 'File too large. Maximum size is 10MB'
      });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' 
          ? 'يمكن رفع ملف واحد فقط'
          : 'Only one file allowed'
      });
    }
    
    return res.status(400).json({
      success: false,
      error: lang === 'ar' ? 'خطأ في رفع الملف' : 'File upload error'
    });
  }
  
  if (error.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }
  
  next(error);
};

// User profile routes (require authentication)
router.get('/profile', authenticateUser, getUserProfile);
router.put('/profile', authenticateUser, rateLimiter(10, 15), updateUserProfile);

// Avatar upload route (require email verification)
router.post('/avatar', 
  authenticateUser, 
  requireEmailVerification,
  rateLimiter(5, 15), // 5 uploads per 15 minutes
  upload.single('avatar'),
  handleUploadError,
  uploadAvatar
);

// Admin routes for avatar moderation (require admin authentication)
router.get('/admin/avatars/pending', 
  authenticateToken, // Use organization admin auth
  getPendingAvatars
);

router.put('/admin/avatars/:userId/moderate', 
  authenticateToken, // Use organization admin auth
  rateLimiter(20, 15),
  moderateAvatar
);

export default router;
