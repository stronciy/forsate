import { query } from '../config/postgres.js';

// @desc    Get menu by location for public display
// @route   GET /api/v1/public/menus/:location
// @access  Public
export const getPublicMenu = async (req, res) => {
  try {
    const { location } = req.params;
    const { lang = 'en' } = req.query;

    // Get menu for the specified location
    const menuResult = await query(`
      SELECT m.* FROM menus m
      WHERE m.location = $1 AND m.is_active = true
      LIMIT 1
    `, [location]);

    if (menuResult.rows.length === 0) {
      return res.json({
        success: true,
        data: {
          menu: null,
          items: []
        }
      });
    }

    const menu = menuResult.rows[0];

    // Get menu items with page information
    const itemsResult = await query(`
      SELECT 
        mi.*,
        p.title as page_title,
        p.title_ar as page_title_ar,
        p.slug as page_slug,
        p.slug_ar as page_slug_ar,
        p.status as page_status
      FROM menu_items mi
      LEFT JOIN pages p ON mi.page_id = p.id
      WHERE mi.menu_id = $1 AND mi.is_visible = true
      ORDER BY mi.sort_order ASC
    `, [menu.id]);

    // Build menu hierarchy
    const menuItems = buildMenuHierarchy(itemsResult.rows, lang);

    res.json({
      success: true,
      data: {
        menu: {
          id: menu.id,
          name: lang === 'ar' && menu.name_ar ? menu.name_ar : menu.name,
          location: menu.location
        },
        items: menuItems
      }
    });
  } catch (error) {
    console.error('Get public menu error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching menu',
      error: error.message
    });
  }
};

// @desc    Get all active menus for public display
// @route   GET /api/v1/public/menus
// @access  Public
export const getPublicMenus = async (req, res) => {
  try {
    const { lang = 'en' } = req.query;

    // Get all active menus with their items
    const result = await query(`
      SELECT 
        m.id as menu_id,
        m.name as menu_name,
        m.name_ar as menu_name_ar,
        m.location,
        mi.id as item_id,
        mi.parent_id,
        mi.type,
        mi.title,
        mi.title_ar,
        mi.url,
        mi.target,
        mi.sort_order,
        p.title as page_title,
        p.title_ar as page_title_ar,
        p.slug as page_slug,
        p.slug_ar as page_slug_ar,
        p.status as page_status
      FROM menus m
      LEFT JOIN menu_items mi ON m.id = mi.menu_id AND mi.is_visible = true
      LEFT JOIN pages p ON mi.page_id = p.id
      WHERE m.is_active = true
      ORDER BY m.location, mi.sort_order ASC
    `);

    // Group by menu location
    const menusByLocation = {};
    
    result.rows.forEach(row => {
      if (!menusByLocation[row.location]) {
        menusByLocation[row.location] = {
          menu: {
            id: row.menu_id,
            name: lang === 'ar' && row.menu_name_ar ? row.menu_name_ar : row.menu_name,
            location: row.location
          },
          items: []
        };
      }

      if (row.item_id) {
        const item = {
          id: row.item_id,
          parent_id: row.parent_id,
          type: row.type,
          title: lang === 'ar' && row.title_ar ? row.title_ar : row.title,
          url: getItemUrl(row, lang),
          target: row.target,
          sort_order: row.sort_order
        };

        menusByLocation[row.location].items.push(item);
      }
    });

    // Build hierarchy for each menu
    Object.keys(menusByLocation).forEach(location => {
      menusByLocation[location].items = buildMenuHierarchy(
        menusByLocation[location].items, 
        lang
      );
    });

    res.json({
      success: true,
      data: menusByLocation
    });
  } catch (error) {
    console.error('Get public menus error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching menus',
      error: error.message
    });
  }
};

// Helper function to get item URL based on type and language
function getItemUrl(item, lang = 'en') {
  switch (item.type) {
    case 'page':
      if (item.page_status !== 'published') {
        return null; // Don't show unpublished pages
      }
      const slug = lang === 'ar' && item.page_slug_ar ? item.page_slug_ar : item.page_slug;
      return slug ? `/${lang}/${slug}` : null;
    
    case 'external':
    case 'custom':
      return item.url;
    
    default:
      return item.url;
  }
}

// Helper function to build menu hierarchy
function buildMenuHierarchy(items, lang = 'en') {
  const itemMap = new Map();
  const rootItems = [];

  // Create a map of all items with processed data
  items.forEach(item => {
    const processedItem = {
      id: item.id || item.item_id,
      title: lang === 'ar' && item.title_ar ? item.title_ar : item.title,
      url: item.url || getItemUrl(item, lang),
      target: item.target || '_self',
      type: item.type,
      children: []
    };

    // Only include items with valid URLs
    if (processedItem.url) {
      itemMap.set(processedItem.id, processedItem);
    }
  });

  // Build hierarchy
  items.forEach(item => {
    const itemId = item.id || item.item_id;
    const menuItem = itemMap.get(itemId);
    
    if (menuItem) {
      if (item.parent_id) {
        const parent = itemMap.get(item.parent_id);
        if (parent) {
          parent.children.push(menuItem);
        }
      } else {
        rootItems.push(menuItem);
      }
    }
  });

  return rootItems;
}
