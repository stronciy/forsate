import multer from 'multer';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs-extra';

// Создаем папки для загрузки если их нет
const createUploadDirs = async () => {
  const dirs = [
    'uploads',
    'uploads/chance-images',
  'uploads/chance-images/original',
  'uploads/chance-images/large',
  'uploads/chance-images/medium',
  'uploads/chance-images/small',
  'uploads/chance-images/thumb'
  ];

  try {
    for (const dir of dirs) {
      await fs.ensureDir(dir);
    }
  } catch (error) {
    console.warn('Warning: Could not create upload directories:', error.message);
  }
};

// Инициализируем папки при запуске (с обработкой ошибок)
createUploadDirs().catch(err => {
  console.warn('Warning: Failed to create upload directories on startup:', err.message);
});

// Конфигурация multer для временного хранения
const storage = multer.memoryStorage();

// Функция для создания миниатюры видео с надписью "Video"
const createVideoThumbnail = async (filename) => {
  const thumbnailFilename = filename.replace(path.extname(filename), '_thumb.webp');
  const thumbnailPath = path.join('uploads', 'chance-images', 'thumb', thumbnailFilename);
  
  // Создаем изображение 150x150 с надписью "Video"
  const thumbnail = await sharp({
    create: {
      width: 150,
      height: 150,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0.8 }
    }
  })
  .composite([
    {
      input: Buffer.from(
        `<svg width="150" height="150" xmlns="http://www.w3.org/2000/svg">
          <rect width="150" height="150" fill="#1f2937" rx="8"/>
          <circle cx="75" cy="60" r="20" fill="#ffffff" opacity="0.9"/>
          <polygon points="68,50 68,70 85,60" fill="#1f2937"/>
          <text x="75" y="100" font-family="Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="#ffffff">Video</text>
        </svg>`
      ),
      top: 0,
      left: 0
    }
  ])
  .webp({ quality: 75 })
  .toFile(thumbnailPath);
  
  return {
    path: thumbnailPath,
    filename: thumbnailFilename
  };
};

// Фильтр файлов - изображения и видео
const fileFilter = (req, file, cb) => {
  console.log('🔍 File filter checking:', {
    filename: file.originalname,
    mimetype: file.mimetype,
    size: file.size
  });

  const allowedTypes = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'video/x-msvideo',
    'video/webm'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    console.log('✅ File type allowed:', file.mimetype);
    cb(null, true);
  } else {
    console.log('❌ File type rejected:', file.mimetype, 'Allowed types:', allowedTypes);
    const error = new Error(`Неверный тип файла. Получен: ${file.mimetype}. Разрешены: ${allowedTypes.join(', ')}`);
    error.code = 'INVALID_FILE_TYPE';
    cb(error, false);
  }
};

// Настройки multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB максимум
    files: 5 // Максимум 5 файлов за раз
  }
});

// Размеры для разных версий изображений
const imageSizes = {
  large: { width: 1200, height: 800, quality: 90 },
  medium: { width: 800, height: 600, quality: 85 },
  small: { width: 400, height: 300, quality: 80 },
  thumb: { width: 150, height: 150, quality: 75 }
};

// Функция для обработки и сохранения изображений
const processImage = async (buffer, filename, originalName) => {
  console.log('🔧 processImage called:', { filename, originalName, bufferSize: buffer.length });
  
  const ext = path.extname(originalName).toLowerCase();
  const baseName = filename.replace(ext, '');
  
  const results = {
    original: path.resolve(`uploads/chance-images/original/${filename}`),
    large: path.resolve(`uploads/chance-images/large/${baseName}_large.webp`),
    medium: path.resolve(`uploads/chance-images/medium/${baseName}_medium.webp`),
    small: path.resolve(`uploads/chance-images/small/${baseName}_small.webp`),
    thumb: path.resolve(`uploads/chance-images/thumb/${baseName}_thumb.webp`)
  };

  console.log('📁 Target paths:', results);

  try {
    // Сохраняем оригинал
    console.log('💾 Saving original image...');
    await fs.writeFile(results.original, buffer);
    console.log('✅ Original image saved:', results.original);

    // Создаем разные размеры
    console.log('🔄 Creating resized versions...');
    for (const [size, config] of Object.entries(imageSizes)) {
      console.log(`📐 Creating ${size} version: ${config.width}x${config.height}, quality: ${config.quality}`);
      await sharp(buffer)
        .resize(config.width, config.height, {
          fit: 'cover',
          position: 'center'
        })
        .webp({ quality: config.quality })
        .toFile(results[size]);
      console.log(`✅ ${size} version created:`, results[size]);
    }

    console.log('🎉 All image versions created successfully');
    return results;
  } catch (error) {
    console.error('❌ Ошибка обработки изображения:', {
      filename,
      originalName,
      error: error.message,
      stack: error.stack
    });
    throw new Error(`Не удалось обработать изображение ${originalName}: ${error.message}`);
  }
};

// Middleware для загрузки изображений лотереи
export const uploadChanceImages = (req, res, next) => {
  console.log('🔄 uploadChanceImages middleware called');
  console.log('📋 Request headers:', req.headers);
  console.log('📋 Content-Type:', req.headers['content-type']);
  
  const multerMiddleware = upload.array('images', 5);
  multerMiddleware(req, res, (err) => {
    if (err) {
      console.error('❌ Multer error:', err);
      console.error('❌ Error code:', err.code);
      console.error('❌ Error message:', err.message);
      return next(err);
    }
    console.log('✅ Multer processing completed');
    console.log('📁 Files processed by multer:', req.files ? req.files.length : 0);
    if (req.files && req.files.length > 0) {
      req.files.forEach((file, index) => {
        console.log(`📄 File ${index + 1}:`, {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size
        });
      });
    }
    next();
  });
};

// Middleware для обработки загруженных изображений и видео
export const processChanceImages = async (req, res, next) => {
  console.log('🔄 processChanceImages middleware called');
  console.log('📁 Files received:', req.files ? req.files.length : 0);
  console.log('📋 Request details:', {
    url: req.url,
    method: req.method,
    contentType: req.headers['content-type'],
    userAgent: req.headers['user-agent']
  });
  
  if (!req.files || req.files.length === 0) {
    console.log('❌ No files found, skipping processing');
    return next();
  }

  try {
    const processedImages = [];
    console.log('🚀 Starting file processing...');
    console.log('📊 Processing details:', {
      totalFiles: req.files.length,
      timestamp: new Date().toISOString()
    });

    for (const file of req.files) {
      console.log('📄 Processing file:', {
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        encoding: file.encoding
      });
      
      // Генерируем уникальное имя файла
      const filename = `${uuidv4()}${path.extname(file.originalname)}`;
      const isVideo = file.mimetype.startsWith('video/');
      
      console.log('🔧 Generated filename:', filename, 'isVideo:', isVideo);
      
      if (isVideo) {
        console.log('🎥 Processing video file...');
        // Для видео - сохраняем оригинал без обработки
        const originalPath = path.join('uploads', 'chance-images', 'original', filename);
        console.log('📁 Creating directory:', path.dirname(originalPath));
        await fs.ensureDir(path.dirname(originalPath));
        console.log('💾 Saving video file to:', originalPath);
        await fs.writeFile(originalPath, file.buffer);
        console.log('✅ Video file saved successfully, size:', file.buffer.length, 'bytes');
        
        // Создаем миниатюру видео с надписью "Video"
        console.log('🖼️ Creating video thumbnail...');
        const thumbnail = await createVideoThumbnail(filename);
        console.log('✅ Video thumbnail created:', thumbnail.filename);
        
        // Добавляем информацию о видео
        processedImages.push({
          filename,
          originalName: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          type: 'video',
          paths: { 
            original: originalPath,
            thumb: thumbnail.path
          },
          // URL для доступа к видео
          urls: {
            original: `/chance-images/original/${filename}`,
            large: `/chance-images/original/${filename}`,
            medium: `/chance-images/original/${filename}`,
            small: `/chance-images/original/${filename}`,
            thumb: `/chance-images/thumb/${thumbnail.filename}`
          }
        });
      } else {
        console.log('🖼️ Processing image file...');
        // Для изображений - обрабатываем как раньше
        const imagePaths = await processImage(file.buffer, filename, file.originalname);
        console.log('✅ Image processed successfully, paths:', Object.keys(imagePaths));
        
        // Добавляем информацию об изображении
        processedImages.push({
          filename,
          originalName: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          type: 'image',
          paths: imagePaths,
          // URL для доступа к изображениям
          urls: {
            original: `/chance-images/original/${filename}`,
            large: `/chance-images/large/${filename.replace(path.extname(filename), '_large.webp')}`,
            medium: `/chance-images/medium/${filename.replace(path.extname(filename), '_medium.webp')}`,
            small: `/chance-images/small/${filename.replace(path.extname(filename), '_small.webp')}`,
            thumb: `/chance-images/thumb/${filename.replace(path.extname(filename), '_thumb.webp')}`
          }
        });
      }
    }

    // Добавляем обработанные изображения в запрос
    req.processedImages = processedImages;
    console.log('✅ Processing completed successfully, processed', processedImages.length, 'files');
    next();
  } catch (error) {
    console.error('❌ Ошибка обработки изображений:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({
      success: false,
      error: 'Ошибка обработки изображений',
      details: error.message
    });
  }
};

// Middleware для обработки ошибок загрузки
export const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'Файл слишком большой',
        details: 'Максимальный размер файла: 10MB'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Слишком много файлов',
        details: 'Максимум 5 файлов за раз'
      });
    }
  }

  if (error.message === 'Только изображения разрешены для загрузки') {
    return res.status(400).json({
      success: false,
      error: 'Неверный тип файла',
      details: 'Разрешены только изображения (JPG, PNG, GIF, WebP)'
    });
  }

  next(error);
};

export default upload;
