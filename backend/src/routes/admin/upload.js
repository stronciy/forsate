import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  uploadPageImage,
  deletePageImage,
  getPageImages,
  uploadPageImageSingle,
  validatePageImage,
  uploadImages,
  uploadCompetitionImages,
  uploadCompetitionImagesMultiple
} from '../../controllers/uploadController.js';
import { adminOnly } from '../../middleware/auth.js';
import { 
  uploadChanceImages,
  processChanceImages, 
  handleUploadError 
} from '../../middleware/upload.js';

const router = express.Router();

// Page image upload routes
router.post('/page-image', adminOnly, uploadPageImageSingle, uploadPageImage);
router.delete('/page-image/:filename', adminOnly, deletePageImage);
router.get('/page-images', adminOnly, getPageImages);
router.get('/page-image/validate/:filename', adminOnly, validatePageImage);

// Chance images upload routes for admin
router.post('/chance-images', adminOnly, uploadChanceImages, handleUploadError, processChanceImages, uploadImages);

// Competition image upload routes
router.post('/competition-images', adminOnly, uploadCompetitionImagesMultiple, handleUploadError, uploadCompetitionImages);
// Legacy route alias for singular form (for compatibility)
router.post('/competition-image', adminOnly, uploadCompetitionImagesMultiple, handleUploadError, uploadCompetitionImages);

// Public endpoint to serve page images directly (for testing)
router.get('/page-images/:filename', (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(process.cwd(), '..', 'public', 'images', 'page-images', filename);

  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({
      success: false,
      message: 'Image not found',
      error: `The file ${filename} does not exist on the server`
    });
  }
});

// Debug endpoint to check uploads directory status
router.get('/debug/status', (req, res) => {
  try {
    const publicImagesDir = path.join(process.cwd(), '..', 'public', 'images');
    const pageImagesDir = path.join(publicImagesDir, 'page-images');

    const status = {
      publicImagesDir: {
        path: publicImagesDir,
        exists: fs.existsSync(publicImagesDir),
        permissions: fs.existsSync(publicImagesDir) ? fs.statSync(publicImagesDir).mode.toString(8) : null
      },
      pageImagesDir: {
        path: pageImagesDir,
        exists: fs.existsSync(pageImagesDir),
        permissions: fs.existsSync(pageImagesDir) ? fs.statSync(pageImagesDir).mode.toString(8) : null,
        files: fs.existsSync(pageImagesDir) ? fs.readdirSync(pageImagesDir).slice(0, 10) : []
      },
      workingDirectory: process.cwd(),
      nodeEnv: process.env.NODE_ENV
    };

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
