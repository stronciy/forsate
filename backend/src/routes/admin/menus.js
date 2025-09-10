import express from 'express';
import { body, param } from 'express-validator';
import { 
  getMenus, 
  getMenu, 
  createMenu, 
  updateMenu, 
  deleteMenu,
  getMenuLocations,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  reorderMenuItems
} from '../../controllers/menuController.js';
import { adminOnly } from '../../middleware/auth.js';
import { validate } from '../../middleware/validation.js';

const router = express.Router();

// Menu locations routes
router.get('/locations', adminOnly, getMenuLocations);

// Menu routes
router.get('/', adminOnly, getMenus);

router.get('/:id', [
  adminOnly,
  param('id').isUUID().withMessage('Invalid menu ID')
], validate, getMenu);

router.post('/', [
  adminOnly,
  body('name').notEmpty().withMessage('Menu name is required'),
  body('name_ar').optional(),
  body('location').optional()
], validate, createMenu);

router.put('/:id', [
  adminOnly,
  param('id').isUUID().withMessage('Invalid menu ID'),
  body('name').notEmpty().withMessage('Menu name is required'),
  body('name_ar').optional(),
  body('location').optional(),
  body('is_active').optional().isBoolean()
], validate, updateMenu);

router.delete('/:id', [
  adminOnly,
  param('id').isUUID().withMessage('Invalid menu ID')
], validate, deleteMenu);

// Menu items routes
router.post('/:menuId/items', [
  adminOnly,
  param('menuId').isUUID().withMessage('Invalid menu ID'),
  body('type').isIn(['page', 'external', 'custom']).withMessage('Invalid menu item type'),
  body('title').notEmpty().withMessage('Title is required'),
  body('title_ar').optional(),
  body('url').optional(),
  body('page_id').optional().isUUID().withMessage('Invalid page ID'),
  body('parent_id').optional().isUUID().withMessage('Invalid parent ID'),
  body('target').optional().isIn(['_self', '_blank']),
  body('css_classes').optional(),
  body('description').optional(),
  body('description_ar').optional(),
  body('sort_order').optional().isInt({ min: 0 })
], validate, createMenuItem);

router.put('/items/:id', [
  adminOnly,
  param('id').isUUID().withMessage('Invalid menu item ID'),
  body('title').notEmpty().withMessage('Title is required'),
  body('title_ar').optional(),
  body('url').optional(),
  body('page_id').optional().isUUID().withMessage('Invalid page ID'),
  body('parent_id').optional().isUUID().withMessage('Invalid parent ID'),
  body('target').optional().isIn(['_self', '_blank']),
  body('css_classes').optional(),
  body('description').optional(),
  body('description_ar').optional(),
  body('sort_order').optional().isInt({ min: 0 }),
  body('is_visible').optional().isBoolean()
], validate, updateMenuItem);

router.delete('/items/:id', [
  adminOnly,
  param('id').isUUID().withMessage('Invalid menu item ID')
], validate, deleteMenuItem);

router.put('/:menuId/reorder', [
  adminOnly,
  param('menuId').isUUID().withMessage('Invalid menu ID'),
  body('items').isArray().withMessage('Items must be an array'),
  body('items.*.id').isUUID().withMessage('Invalid item ID'),
  body('items.*.sort_order').isInt({ min: 0 }).withMessage('Invalid sort order'),
  body('items.*.parent_id').optional().isUUID().withMessage('Invalid parent ID')
], validate, reorderMenuItems);

export default router;
