import express from 'express';
import {
    createPage,
    getAllPages,
    getPageById,
    updatePage,
    deletePage
} from '../../controllers/pageController.js';
import { adminOnly } from '../../middleware/auth.js';

const router = express.Router();

// All routes here are prefixed with /api/v1/admin/pages
router.route('/')
    .post(adminOnly, createPage)
    .get(adminOnly, getAllPages);

router.route('/:id')
    .get(adminOnly, getPageById)
    .put(adminOnly, updatePage)
    .delete(adminOnly, deletePage);

export default router;
