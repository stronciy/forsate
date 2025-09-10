import express from 'express';
import { 
  uploadImages, 
  deleteImage, 
  getImageInfo,
  uploadLogo,
  deleteLogo,
  uploadLogoSingle
} from '../controllers/uploadController.js';
import { protectOrg } from '../middleware/orgAuth.js';
import { uploadMiddleware } from '../middleware/upload.js';

const router = express.Router();

// Organization logo routes
router.post('/logo', protectOrg, uploadLogoSingle, uploadLogo);
router.delete('/logo', protectOrg, deleteLogo);

// Chance images routes (existing)
router.post('/chance-images', protectOrg, uploadMiddleware, uploadImages);
router.delete('/image/:filename', protectOrg, deleteImage);
router.get('/image/:filename', protectOrg, getImageInfo);

export default router;
