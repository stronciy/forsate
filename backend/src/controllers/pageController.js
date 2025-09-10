import { pool } from '../config/postgres.js';

// Utility function to create slug from title
const createSlug = (title) => {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim('-'); // Remove leading/trailing hyphens
};

// Utility to generate a unique slug
const generateUniqueSlug = async (title, isArabic = false) => {
  let slug = createSlug(title);
  let uniqueSlug = slug;
  let counter = 1;

  const columnName = isArabic ? 'slug_ar' : 'slug';

  while (true) {
    const result = await pool.query(`SELECT id FROM pages WHERE ${columnName} = $1`, [uniqueSlug]);
    if (result.rows.length === 0) {
      break;
    }
    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }
  return uniqueSlug;
};

// @desc    Create a new page
// @route   POST /api/v1/admin/pages
// @access  Private (Admin)
export const createPage = async (req, res) => {
  try {
    const { title, body, status = 'draft', title_ar, body_ar } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const slug = await generateUniqueSlug(title);
    const slug_ar = title_ar ? await generateUniqueSlug(title_ar, true) : '';

    const result = await pool.query(`
      INSERT INTO pages (title, slug, body, status, title_ar, slug_ar, body_ar, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
      RETURNING *
    `, [title, slug, body, status, title_ar || '', slug_ar, body_ar || '']);

    const page = result.rows[0];
    res.status(201).json(page);
  } catch (error) {
    console.error('Error creating page:', error);
    res.status(500).json({ message: 'Error creating page', error: error.message });
  }
};

// @desc    Get all pages
// @route   GET /api/v1/admin/pages
// @access  Private (Admin)
export const getAllPages = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM pages
      ORDER BY created_at DESC
    `);

    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error fetching pages:', error);
    res.status(500).json({ message: 'Error fetching pages', error: error.message });
  }
};

// @desc    Get a single page by ID
// @route   GET /api/v1/admin/pages/:id
// @access  Private (Admin)
export const getPageById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM pages WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Page not found' });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching page:', error);
    res.status(500).json({ message: 'Error fetching page', error: error.message });
  }
};

// @desc    Update a page
// @route   PUT /api/v1/admin/pages/:id
// @access  Private (Admin)
export const updatePage = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, body, status, title_ar, body_ar } = req.body;

    // Check if page exists
    const existingResult = await pool.query('SELECT * FROM pages WHERE id = $1', [id]);
    if (existingResult.rows.length === 0) {
      return res.status(404).json({ message: 'Page not found' });
    }

    const existingPage = existingResult.rows[0];
    let updateFields = [];
    let updateValues = [];
    let paramIndex = 1;

    // Build dynamic update query
    if (body !== undefined) {
      updateFields.push(`body = $${paramIndex}`);
      updateValues.push(body);
      paramIndex++;
    }

    if (body_ar !== undefined) {
      updateFields.push(`body_ar = $${paramIndex}`);
      updateValues.push(body_ar);
      paramIndex++;
    }

    if (status !== undefined) {
      updateFields.push(`status = $${paramIndex}`);
      updateValues.push(status);
      paramIndex++;
    }

    // If title is changed, generate a new slug
    if (title && title !== existingPage.title) {
      const newSlug = await generateUniqueSlug(title);
      updateFields.push(`title = $${paramIndex}`);
      updateValues.push(title);
      paramIndex++;
      updateFields.push(`slug = $${paramIndex}`);
      updateValues.push(newSlug);
      paramIndex++;
    }

    // If Arabic title is changed, generate a new Arabic slug
    if (title_ar !== undefined && title_ar !== existingPage.title_ar) {
      const newSlugAr = title_ar ? await generateUniqueSlug(title_ar, true) : '';
      updateFields.push(`title_ar = $${paramIndex}`);
      updateValues.push(title_ar);
      paramIndex++;
      updateFields.push(`slug_ar = $${paramIndex}`);
      updateValues.push(newSlugAr);
      paramIndex++;
    }

    updateFields.push(`updated_at = NOW()`);
    updateValues.push(id);

    const updateQuery = `
      UPDATE pages
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(updateQuery, updateValues);
    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Error updating page:', error);
    res.status(500).json({ message: 'Error updating page', error: error.message });
  }
};

// @desc    Delete a page
// @route   DELETE /api/v1/admin/pages/:id
// @access  Private (Admin)
export const deletePage = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM pages WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Page not found' });
    }

    res.status(200).json({ message: 'Page deleted successfully' });
  } catch (error) {
    console.error('Error deleting page:', error);
    res.status(500).json({ message: 'Error deleting page', error: error.message });
  }
};

// @desc    Get a single page by slug for public view
// @route   GET /api/v1/public/pages/:slug
// @access  Public
export const getPublicPageBySlug = async (req, res) => {
    try {
        const { slug } = req.params;
        const result = await pool.query(`
          SELECT * FROM pages
          WHERE slug = $1 AND status = 'published'
        `, [slug]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Page not found or not published' });
        }

        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching page:', error);
        res.status(500).json({ message: 'Error fetching page', error: error.message });
    }
};
