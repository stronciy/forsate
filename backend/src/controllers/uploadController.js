import fs from 'fs-extra';
import path from 'path';
import { query } from '../config/postgres.js';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Upload and process images
// @route   POST /api/v1/upload/chance-images
// @access  Private (Organization)
export const uploadImages = async (req, res) => {
  try {
    if (!req.processedImages || req.processedImages.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Изображения не найдены',
        details: 'Пожалуйста, выберите изображения для загрузки'
      });
    }

    // For admin users, organizationId might not be available
    const organizationId = (req.user && req.user.organizationId) || null;
    // Handle admin uploads - admin IDs might not be valid UUIDs
    let uploadedBy = null;
    if (req.user && req.user.id) {
      uploadedBy = req.user.id;
    } else if (req.admin && req.admin.id) {
      // For admin users, we'll use null since admin-1 is not a valid UUID
      // and doesn't exist in organization_users table
      uploadedBy = null;
    }
    const uploadedImages = [];



    // Сохраняем информацию о загруженных изображениях в базу данных
    for (const image of req.processedImages) {
      const result = await query(`
        INSERT INTO uploaded_images (
          organization_id,
          filename,
          original_name,
          file_size,
          mime_type,
          image_paths,
          image_urls,
          uploaded_by,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        RETURNING *
      `, [
        organizationId,
        image.filename,
        image.originalName,
        image.size,
        image.mimetype,
        JSON.stringify(image.paths),
        JSON.stringify(image.urls),
        uploadedBy
      ]);

      uploadedImages.push({
        id: result.rows[0].id,
        filename: image.filename,
        originalName: image.originalName,
        size: image.size,
        urls: image.urls,
        uploadedAt: result.rows[0].created_at
      });
    }

    res.status(201).json({
      success: true,
      message: `Успешно загружено ${uploadedImages.length} изображений`,
      data: {
        images: uploadedImages,
        count: uploadedImages.length
      }
    });

  } catch (error) {
    console.error('Ошибка загрузки изображений:', error);
    
    // Удаляем файлы в случае ошибки
    if (req.processedImages) {
      for (const image of req.processedImages) {
        try {
          if (image.type === 'video') {
            // Для видео удаляем только сам файл
            await fs.remove(image.paths.original);
          } else {
            // Для изображений удаляем всю папку с размерами
            await fs.remove(path.dirname(image.paths.original));
          }
        } catch (cleanupError) {
          console.error('Ошибка очистки файлов:', cleanupError);
        }
      }
    }

    res.status(500).json({
      success: false,
      error: 'Ошибка сервера при загрузке изображений',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete uploaded image
// @route   DELETE /api/v1/upload/image/:filename
// @access  Private (Organization)
export const deleteImage = async (req, res) => {
  try {
    const { filename } = req.params;
    const organizationId = req.user.organizationId;

    // Находим изображение в базе данных
    const result = await query(`
      SELECT * FROM uploaded_images 
      WHERE filename = $1 AND organization_id = $2
    `, [filename, organizationId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Изображение не найдено'
      });
    }

    const image = result.rows[0];
    const imagePaths = typeof image.image_paths === 'string'
      ? JSON.parse(image.image_paths)
      : image.image_paths;

    // Удаляем файлы с диска
    try {
      for (const imagePath of Object.values(imagePaths)) {
        if (await fs.pathExists(imagePath)) {
          await fs.remove(imagePath);
        }
      }
    } catch (fileError) {
      console.error('Ошибка удаления файлов:', fileError);
    }

    // Удаляем запись из базы данных
    await query(`
      DELETE FROM uploaded_images 
      WHERE filename = $1 AND organization_id = $2
    `, [filename, organizationId]);

    res.json({
      success: true,
      message: 'Изображение успешно удалено'
    });

  } catch (error) {
    console.error('Ошибка удаления изображения:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка сервера при удалении изображения',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get image information
// @route   GET /api/v1/upload/image/:filename
// @access  Private (Organization)
export const getImageInfo = async (req, res) => {
  try {
    const { filename } = req.params;
    const organizationId = req.user.organizationId;

    const result = await query(`
      SELECT 
        id,
        filename,
        original_name,
        file_size,
        mime_type,
        image_urls,
        created_at,
        ou.first_name || ' ' || ou.last_name as uploaded_by_name
      FROM uploaded_images ui
      LEFT JOIN organization_users ou ON ui.uploaded_by = ou.id
      WHERE ui.filename = $1 AND ui.organization_id = $2
    `, [filename, organizationId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Изображение не найдено'
      });
    }

    const image = result.rows[0];

    res.json({
      success: true,
      data: {
        id: image.id,
        filename: image.filename,
        originalName: image.original_name,
        size: image.file_size,
        mimeType: image.mime_type,
        urls: JSON.parse(image.image_urls),
        uploadedAt: image.created_at,
        uploadedBy: image.uploaded_by_name
      }
    });

  } catch (error) {
    console.error('Ошибка получения информации об изображении:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка сервера при получении информации об изображении',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
const logosDir = path.join(uploadsDir, 'logos');

// Function to ensure directories exist
const ensureDirectoriesExist = () => {
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    if (!fs.existsSync(logosDir)) {
      fs.mkdirSync(logosDir, { recursive: true });
    }
  } catch (error) {
    console.warn('Warning: Could not create upload directories:', error.message);
  }
};

// Configure multer for logo upload
const logoStorage = multer.memoryStorage();

const logoFileFilter = (req, file, cb) => {
  // Check file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

const logoUpload = multer({
  storage: logoStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: logoFileFilter,
});

// @desc    Upload organization logo
// @route   POST /api/v1/upload/logo
// @access  Private (Organization)
export const uploadLogo = async (req, res) => {
  try {
    // Ensure upload directories exist
    ensureDirectoriesExist();

    const userId = req.user.id;
    const organizationId = req.user.organizationId;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    // Generate unique filename
    const fileExtension = '.jpg'; // Always save as JPEG for consistency
    const fileName = `logo-${organizationId}-${uuidv4()}${fileExtension}`;
    const filePath = path.join(logosDir, fileName);

    // Process image with Sharp
    let processedBuffer;

    try {
      processedBuffer = await sharp(req.file.buffer)
        .resize(400, 400, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({ quality: 90 })
        .toBuffer();
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: 'Invalid image file'
      });
    }

    // Get current logo URL to delete old file
    const currentResult = await query(`
      SELECT logo_url FROM organizations WHERE id = $1
    `, [organizationId]);

    const currentLogoUrl = currentResult.rows[0]?.logo_url;

    // Delete old logo file if it exists and is a local file
    if (currentLogoUrl && currentLogoUrl.startsWith('/uploads/')) {
      const oldFilePath = path.join(__dirname, '../../', currentLogoUrl);
      if (fs.existsSync(oldFilePath)) {
        try {
          fs.unlinkSync(oldFilePath);
        } catch (error) {
          console.warn('Could not delete old logo file:', error);
        }
      }
    }

    // Save processed image
    fs.writeFileSync(filePath, processedBuffer);

    // Generate URL
    const logoUrl = `/uploads/logos/${fileName}`;

    // Update organization logo in database
    await query(`
      UPDATE organizations
      SET logo_url = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [logoUrl, organizationId]);

    res.json({
      success: true,
      message: 'Logo uploaded successfully',
      data: {
        logoUrl: logoUrl,
        fileName: fileName
      }
    });

  } catch (error) {
    console.error('Upload logo error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during file upload'
    });
  }
};

// @desc    Delete organization logo
// @route   DELETE /api/v1/upload/logo
// @access  Private (Organization)
export const deleteLogo = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;

    // Get current logo URL from database
    const result = await query(`
      SELECT logo_url FROM organizations WHERE id = $1
    `, [organizationId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const currentLogoUrl = result.rows[0].logo_url;

    // Delete file if it exists and is a local file
    if (currentLogoUrl && currentLogoUrl.startsWith('/uploads/')) {
      const filePath = path.join(__dirname, '../../', currentLogoUrl);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (error) {
          console.warn('Could not delete logo file:', error);
        }
      }
    }

    // Update database to remove logo URL
    await query(`
      UPDATE organizations
      SET logo_url = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [organizationId]);

    res.json({
      success: true,
      message: 'Logo deleted successfully'
    });

  } catch (error) {
    console.error('Delete logo error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during logo deletion'
    });
  }
};

// Multer middleware for single logo upload
export const uploadLogoSingle = logoUpload.single('logo');

// Page images upload configuration - using public/images for direct web access
const pageImagesDir = path.join(process.cwd(), '..', 'public', 'images', 'page-images');

// Ensure page images directory exists
const ensurePageImagesDirectoryExists = () => {
  try {
    if (!fs.existsSync(pageImagesDir)) {
      fs.mkdirSync(pageImagesDir, { recursive: true });
    }
  } catch (error) {
    console.warn('Warning: Could not create page images directory:', error.message);
  }
};

// Configure multer for page image upload
const pageImageStorage = multer.memoryStorage();

const pageImageFileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.'), false);
  }
};

const pageImageUpload = multer({
  storage: pageImageStorage,
  fileFilter: pageImageFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  }
});

// @desc    Upload image for pages
// @route   POST /api/v1/admin/upload/page-image
// @access  Private (Admin)
export const uploadPageImage = async (req, res) => {
  try {
    ensurePageImagesDirectoryExists();

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Generate unique filename
    const fileExtension = path.extname(req.file.originalname);
    const fileName = `page-image-${Date.now()}-${Math.round(Math.random() * 1E9)}${fileExtension}`;
    const filePath = path.join(pageImagesDir, fileName);

    // Process image with Sharp if available, otherwise save as-is
    let processedBuffer = req.file.buffer;

    try {
      // Resize large images to reasonable size while preserving format
      const sharpInstance = sharp(req.file.buffer)
        .resize(1200, 1200, {
          fit: 'inside',
          withoutEnlargement: true
        });

      // Preserve original format based on file extension
      const ext = fileExtension.toLowerCase();
      if (ext === '.png') {
        processedBuffer = await sharpInstance.png({ quality: 85 }).toBuffer();
      } else if (ext === '.webp') {
        processedBuffer = await sharpInstance.webp({ quality: 85 }).toBuffer();
      } else if (ext === '.gif') {
        // For GIF, save original to preserve animation
        processedBuffer = req.file.buffer;
      } else {
        // Default to JPEG for .jpg, .jpeg and unknown formats
        processedBuffer = await sharpInstance.jpeg({ quality: 85 }).toBuffer();
      }
    } catch (error) {
      console.warn('Sharp processing failed, saving original:', error.message);
      processedBuffer = req.file.buffer;
    }

    // Save the file
    fs.writeFileSync(filePath, processedBuffer);

    const fileUrl = `/public/images/page-images/${fileName}`;

    res.status(200).json({
      success: true,
      message: 'Image uploaded successfully',
      data: {
        url: fileUrl,
        filename: fileName,
        originalName: req.file.originalname,
        size: processedBuffer.length
      }
    });
  } catch (error) {
    console.error('Upload page image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading image',
      error: error.message
    });
  }
};

// @desc    Delete page image
// @route   DELETE /api/v1/admin/upload/page-image/:filename
// @access  Private (Admin)
export const deletePageImage = async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(pageImagesDir, filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    // Delete the file
    fs.unlinkSync(filePath);

    res.status(200).json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    console.error('Delete page image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting image',
      error: error.message
    });
  }
};

// @desc    Get list of page images
// @route   GET /api/v1/admin/upload/page-images
// @access  Private (Admin)
export const getPageImages = async (req, res) => {
  try {
    ensurePageImagesDirectoryExists();

    const files = fs.readdirSync(pageImagesDir);
    const images = files
      .filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
      })
      .map(file => {
        const filePath = path.join(pageImagesDir, file);
        const stats = fs.statSync(filePath);
        return {
          filename: file,
          url: `/public/images/page-images/${file}`,
          size: stats.size,
          uploadedAt: stats.birthtime
        };
      })
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    res.status(200).json({
      success: true,
      data: images
    });
  } catch (error) {
    console.error('Get page images error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching images',
      error: error.message
    });
  }
};

// Multer middleware for page image upload
export const uploadPageImageSingle = pageImageUpload.single('image');

// @desc    Validate if page image exists
// @route   GET /api/v1/admin/upload/page-image/validate/:filename
// @access  Private (Admin)
export const validatePageImage = async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(pageImagesDir, filename);

    // Check if file exists
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      res.status(200).json({
        success: true,
        message: 'File exists',
        data: {
          filename,
          url: `/public/images/page-images/${filename}`,
          size: stats.size,
          lastModified: stats.mtime
        }
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'File not found',
        error: `The file ${filename} does not exist on the server`
      });
    }
  } catch (error) {
    console.error('Validate page image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error validating image',
      error: error.message
    });
  }
};

// Competition image upload functionality
const competitionImagesDir = path.join(__dirname, './public/images/competitions');

const ensureCompetitionImagesDirectoryExists = () => {
  try {
    fs.ensureDirSync(competitionImagesDir);
    console.log('✅ Competition images directory ensured:', competitionImagesDir);
  } catch (error) {
    console.error('❌ Error creating competition images directory:', error);
  }
};

const competitionImageStorage = multer.memoryStorage();

const competitionImageFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|svg|mp4|mov|avi|mkv|webm/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  
  // Check for specific MIME types
  const allowedMimeTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska', 'video/webm'
  ];
  
  const mimetypeAllowed = allowedMimeTypes.includes(file.mimetype);
  
  if (mimetypeAllowed && extname) {
    return cb(null, true);
  } else {
    console.log('File rejected:', {
      filename: file.originalname,
      mimetype: file.mimetype,
      extname: path.extname(file.originalname).toLowerCase()
    });
    cb(new Error(`Invalid file type. Received: ${file.mimetype}. Allowed types: ${allowedMimeTypes.join(', ')}`));
  }
};

const competitionImageUpload = multer({
  storage: competitionImageStorage,
  fileFilter: competitionImageFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  }
});

// @desc    Upload competition images
// @route   POST /api/v1/admin/upload/competition-images
// @access  Private (Admin)
export const uploadCompetitionImages = async (req, res) => {
  try {
    ensureCompetitionImagesDirectoryExists();

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    const uploadedImages = [];

    for (const file of req.files) {
      // Generate unique filename
      const fileExtension = path.extname(file.originalname);
      const fileName = `competition-${Date.now()}-${Math.round(Math.random() * 1E9)}${fileExtension}`;
      const filePath = path.join(competitionImagesDir, fileName);
      const isVideo = file.mimetype.startsWith('video/');

      let processedBuffer = file.buffer;

      // Process only images with Sharp, skip videos
      if (!isVideo) {
        try {
          const sharpInstance = sharp(file.buffer)
            .resize(1200, 1200, {
              fit: 'inside',
              withoutEnlargement: true
            });

          const ext = fileExtension.toLowerCase();
          if (ext === '.png') {
            processedBuffer = await sharpInstance.png({ quality: 85 }).toBuffer();
          } else if (ext === '.webp') {
            processedBuffer = await sharpInstance.webp({ quality: 85 }).toBuffer();
          } else if (ext === '.gif') {
            processedBuffer = file.buffer; // Preserve GIF animation
          } else {
            processedBuffer = await sharpInstance.jpeg({ quality: 85 }).toBuffer();
          }
        } catch (error) {
          console.warn('Sharp processing failed, saving original:', error.message);
          processedBuffer = file.buffer;
        }
      }

      // Save the file
      fs.writeFileSync(filePath, processedBuffer);

      const fileUrl = `/images/competitions/${fileName}`;

      // Create proper structure that matches frontend expectations
      uploadedImages.push({
        id: uuidv4(),
        filename: fileName,
        originalName: file.originalname,
        size: processedBuffer.length,
        type: isVideo ? 'video' : 'image',
        urls: {
          original: fileUrl,
          large: fileUrl,
          medium: fileUrl,
          small: fileUrl,
          thumb: fileUrl
        },
        uploadedAt: new Date().toISOString()
      });
    }

    res.status(200).json({
      success: true,
      message: `Successfully uploaded ${uploadedImages.length} files`,
      data: {
        images: uploadedImages
      }
    });
  } catch (error) {
    console.error('Upload competition images error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading files',
      error: error.message
    });
  }
};

// Multer middleware for competition images upload
export const uploadCompetitionImagesMultiple = competitionImageUpload.array('images', 10);
