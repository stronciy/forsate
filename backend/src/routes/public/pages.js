import express from 'express';
import { getPublicPageBySlug } from '../../controllers/pageController.js';

const router = express.Router();

// All routes here are prefixed with /api/v1/public/pages
router.route('/:slug').get(getPublicPageBySlug);

export default router;
