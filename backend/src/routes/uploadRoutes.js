import express from 'express';
import { protectOrg } from '../middleware/orgAuth.js';
import { 
  uploadChanceImages,
  processChanceImages, 
  handleUploadError 
} from '../middleware/upload.js';
import {
  uploadImages,
  deleteImage,
  getImageInfo,
  uploadLogo,
  deleteLogo,
  uploadLogoSingle
} from '../controllers/uploadController.js';

const router = express.Router();

console.log('🚀 Upload routes module loaded');

// Защищаем все маршруты загрузки
router.use((req, res, next) => {
  console.log('🔍 Upload route accessed:', req.method, req.path);
  next();
});
router.use(protectOrg);

// @desc    Upload chance images
// @route   POST /api/v1/upload/chance-images
// @access  Private (Organization)
router.post('/chance-images',
  uploadChanceImages,
  handleUploadError,
  processChanceImages,
  uploadImages
);

// @desc    Delete uploaded image
// @route   DELETE /api/v1/upload/image/:filename
// @access  Private (Organization)
router.delete('/image/:filename', deleteImage);

// @desc    Get image information
// @route   GET /api/v1/upload/image/:filename
// @access  Private (Organization)
router.get('/image/:filename', getImageInfo);

// @desc    Upload organization logo
// @route   POST /api/v1/upload/logo
// @access  Private (Organization)
router.post('/logo', uploadLogoSingle, uploadLogo);

// @desc    Delete organization logo
// @route   DELETE /api/v1/upload/logo
// @access  Private (Organization)
router.delete('/logo', deleteLogo);

export default router;
