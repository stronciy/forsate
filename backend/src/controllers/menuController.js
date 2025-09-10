import { query } from '../config/postgres.js';
import { t } from '../lib/i18n/index.js';

// @desc    Get all menus
// @route   GET /api/v1/admin/menus
// @access  Private (Admin)
export const getMenus = async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        m.*,
        ml.display_name as location_display_name,
        ml.display_name_ar as location_display_name_ar,
        COUNT(mi.id) as items_count
      FROM menus m
      LEFT JOIN menu_locations ml ON m.location = ml.name
      LEFT JOIN menu_items mi ON m.id = mi.menu_id AND mi.is_visible = true
      GROUP BY m.id, ml.display_name, ml.display_name_ar
      ORDER BY m.created_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Get menus error:', error);
    res.status(500).json({
      success: false,
      message: t(req, 'menu.failed_fetch_menus'),
      error: error.message
    });
  }
};

// @desc    Get menu by ID with items
// @route   GET /api/v1/admin/menus/:id
// @access  Private (Admin)
export const getMenu = async (req, res) => {
  try {
    const { id } = req.params;

    // Get menu details
    const menuResult = await query(`
      SELECT m.*, ml.display_name as location_display_name
      FROM menus m
      LEFT JOIN menu_locations ml ON m.location = ml.name
      WHERE m.id = $1
    `, [id]);

    if (menuResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: t(req, 'menu.menu_not_found')
      });
    }

    // Get menu items with hierarchy
    const itemsResult = await query(`
      SELECT 
        mi.*,
        p.title as page_title,
        p.title_ar as page_title_ar,
        p.slug as page_slug,
        p.slug_ar as page_slug_ar
      FROM menu_items mi
      LEFT JOIN pages p ON mi.page_id = p.id
      WHERE mi.menu_id = $1
      ORDER BY mi.sort_order ASC
    `, [id]);

    const menu = menuResult.rows[0];
    menu.items = buildMenuHierarchy(itemsResult.rows);

    res.json({
      success: true,
      data: menu
    });
  } catch (error) {
    console.error('Get menu error:', error);
    res.status(500).json({
      success: false,
      message: t(req, 'menu.failed_fetch_menus'),
      error: error.message
    });
  }
};

// @desc    Create new menu
// @route   POST /api/v1/admin/menus
// @access  Private (Admin)
export const createMenu = async (req, res) => {
  try {
    const { name, name_ar, location } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: t(req, 'menu.menu_name_required')
      });
    }

    const result = await query(`
      INSERT INTO menus (name, name_ar, location)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [name, name_ar, location]);

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: t(req, 'menu.menu_created_successfully')
    });
  } catch (error) {
    console.error('Create menu error:', error);
    res.status(500).json({
      success: false,
      message: t(req, 'menu.failed_create_menu'),
      error: error.message
    });
  }
};

// @desc    Update menu
// @route   PUT /api/v1/admin/menus/:id
// @access  Private (Admin)
export const updateMenu = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, name_ar, location, is_active } = req.body;

    const result = await query(`
      UPDATE menus 
      SET name = $1, name_ar = $2, location = $3, is_active = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING *
    `, [name, name_ar, location, is_active, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: t(req, 'menu.menu_not_found')
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: t(req, 'menu.menu_updated_successfully')
    });
  } catch (error) {
    console.error('Update menu error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating menu',
      error: error.message
    });
  }
};

// @desc    Delete menu
// @route   DELETE /api/v1/admin/menus/:id
// @access  Private (Admin)
export const deleteMenu = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(`
      DELETE FROM menus WHERE id = $1 RETURNING *
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu not found'
      });
    }

    res.json({
      success: true,
      message: 'Menu deleted successfully'
    });
  } catch (error) {
    console.error('Delete menu error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting menu',
      error: error.message
    });
  }
};

// @desc    Get menu locations
// @route   GET /api/v1/admin/menu-locations
// @access  Private (Admin)
export const getMenuLocations = async (req, res) => {
  try {
    const result = await query(`
      SELECT * FROM menu_locations ORDER BY name
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Get menu locations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching menu locations',
      error: error.message
    });
  }
};

// @desc    Create menu item
// @route   POST /api/v1/admin/menus/:menuId/items
// @access  Private (Admin)
export const createMenuItem = async (req, res) => {
  try {
    const { menuId } = req.params;
    const {
      type, title, title_ar, url, page_id, parent_id,
      target, css_classes, description, description_ar, sort_order
    } = req.body;

    if (!title || !type) {
      return res.status(400).json({
        success: false,
        message: 'Title and type are required'
      });
    }

    const result = await query(`
      INSERT INTO menu_items (
        menu_id, parent_id, type, title, title_ar, url, page_id,
        target, css_classes, description, description_ar, sort_order
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      menuId, parent_id, type, title, title_ar, url, page_id,
      target || '_self', css_classes, description, description_ar, sort_order || 0
    ]);

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Menu item created successfully'
    });
  } catch (error) {
    console.error('Create menu item error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating menu item',
      error: error.message
    });
  }
};

// @desc    Update menu item
// @route   PUT /api/v1/admin/menu-items/:id
// @access  Private (Admin)
export const updateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title, title_ar, url, page_id, parent_id, target,
      css_classes, description, description_ar, sort_order, is_visible
    } = req.body;

    const result = await query(`
      UPDATE menu_items
      SET title = $1, title_ar = $2, url = $3, page_id = $4, parent_id = $5,
          target = $6, css_classes = $7, description = $8, description_ar = $9,
          sort_order = $10, is_visible = $11, updated_at = CURRENT_TIMESTAMP
      WHERE id = $12
      RETURNING *
    `, [
      title, title_ar, url, page_id, parent_id, target,
      css_classes, description, description_ar, sort_order, is_visible, id
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Menu item updated successfully'
    });
  } catch (error) {
    console.error('Update menu item error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating menu item',
      error: error.message
    });
  }
};

// @desc    Delete menu item
// @route   DELETE /api/v1/admin/menu-items/:id
// @access  Private (Admin)
export const deleteMenuItem = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(`
      DELETE FROM menu_items WHERE id = $1 RETURNING *
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    res.json({
      success: true,
      message: 'Menu item deleted successfully'
    });
  } catch (error) {
    console.error('Delete menu item error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting menu item',
      error: error.message
    });
  }
};

// @desc    Update menu items order (for drag & drop)
// @route   PUT /api/v1/admin/menus/:menuId/reorder
// @access  Private (Admin)
export const reorderMenuItems = async (req, res) => {
  try {
    const { menuId } = req.params;
    const { items } = req.body; // Array of {id, sort_order, parent_id}

    if (!Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: 'Items array is required'
      });
    }

    // Update all items in a transaction
    await query('BEGIN');

    for (const item of items) {
      await query(`
        UPDATE menu_items
        SET sort_order = $1, parent_id = $2, updated_at = CURRENT_TIMESTAMP
        WHERE id = $3 AND menu_id = $4
      `, [item.sort_order, item.parent_id, item.id, menuId]);
    }

    await query('COMMIT');

    res.json({
      success: true,
      message: 'Menu items reordered successfully'
    });
  } catch (error) {
    await query('ROLLBACK');
    console.error('Reorder menu items error:', error);
    res.status(500).json({
      success: false,
      message: 'Error reordering menu items',
      error: error.message
    });
  }
};

// Helper function to build menu hierarchy
function buildMenuHierarchy(items) {
  const itemMap = new Map();
  const rootItems = [];

  // Create a map of all items
  items.forEach(item => {
    itemMap.set(item.id, { ...item, children: [] });
  });

  // Build hierarchy
  items.forEach(item => {
    const menuItem = itemMap.get(item.id);
    if (item.parent_id) {
      const parent = itemMap.get(item.parent_id);
      if (parent) {
        parent.children.push(menuItem);
      }
    } else {
      rootItems.push(menuItem);
    }
  });

  return rootItems;
}
