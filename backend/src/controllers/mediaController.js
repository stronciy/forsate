import { pool } from '../config/postgres.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import { t } from '../lib/i18n/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * @desc    Upload media files for competition
 * @route   POST /api/v1/org/competitions/:id/media
 * @access  Private (Organization)
 */
export const uploadCompetitionMedia = async (req, res) => {
  const { id: competitionId } = req.params;
  const files = req.files;

  console.log('📤 uploadCompetitionMedia called:', {
    competitionId,
    filesCount: files ? files.length : 0,
    userAgent: req.get('User-Agent'),
    contentType: req.get('Content-Type')
  });

  if (!files || files.length === 0) {
    console.log('❌ No files found in request');
    return res.status(400).json({
      success: false,
      error: t(req, 'media.no_files_uploaded')
    });
  }

  console.log('📁 Files received:', files.map(f => ({ 
    originalname: f.originalname, 
    mimetype: f.mimetype, 
    size: f.size 
  })));

  try {
    // Verify competition belongs to organization
    const competitionQuery = `
      SELECT id FROM competitions 
      WHERE id = $1 AND organization_id = $2
    `;
    const competitionResult = await pool.query(competitionQuery, [competitionId, req.user.organizationId]);
    
    if (competitionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: t(req, 'competition.competition_not_found')
      });
    }

    const uploadedFiles = [];

    // Separate files by type
    const imageFiles = [];
    const documentFiles = [];
    
    for (const file of files) {
      console.log('🔄 Analyzing file type:', {
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size
      });
      
      if (file.mimetype.startsWith('image/')) {
        imageFiles.push(file);
        console.log('🖼️ Categorized as image file');
      } else {
        documentFiles.push(file);
        console.log('📄 Categorized as document file');
      }
    }
    
    console.log('📊 File categorization complete:', {
      imageFiles: imageFiles.length,
      documentFiles: documentFiles.length
    });

    for (const file of files) {
      try {
        console.log('🔄 Processing file:', {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          category: file.mimetype.startsWith('image/') ? 'image' : 'document'
        });
        
        let processedFile;
        
        if (file.mimetype.startsWith('image/')) {
          console.log('🖼️ Processing as image file');
          // Process image files
        const filename = `${uuidv4()}.webp`;
        const uploadDir = path.join(path.dirname(__filename), '../../public/images/competitions');
        
        // Ensure directory exists
        console.log('📁 Creating image directory:', uploadDir);
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        
        const filePath = path.join(uploadDir, filename);
        
        // Process and save image
        console.log('💾 Saving processed image to:', filePath);
        await sharp(file.buffer)
          .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 85 })
          .toFile(filePath);
        
        processedFile = {
          filename,
          path: filePath,
          url: `/images/competitions/${filename}`,
          size: fs.statSync(filePath).size,
          originalName: file.originalname,
          mimeType: 'image/webp',
          fileType: 'image'
        };
        console.log('✅ Image processed and saved:', { filename, url: processedFile.url });
        } else {
          console.log('📄 Processing as document/other file');
          // Handle other file types (videos, documents)
          const uploadsDir = path.join(__dirname, '../../uploads/chance-images/original');
          console.log('📁 Creating file directory:', uploadsDir);
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          
          const filename = `${uuidv4()}${path.extname(file.originalname)}`;
          const filepath = path.join(uploadsDir, filename);
          
          console.log('💾 Saving file to:', filepath);
          fs.writeFileSync(filepath, file.buffer);
          
          processedFile = {
            filename: filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            fileType: 'document',
            imageUrls: {
              original: `/uploads/chance-images/original/${filename}`
            }
          };
          console.log('✅ File saved:', { filename, url: processedFile.imageUrls.original });
        }

        // Save to database with file type information
        console.log('💾 Inserting file info into database:', {
          competitionId,
          filename: processedFile.filename,
          originalName: processedFile.originalName,
          mimeType: processedFile.mimeType,
          fileType: processedFile.fileType
        });
        
        const insertQuery = `
          INSERT INTO uploaded_images (competition_id, filename, original_name, mime_type, image_urls, file_type)
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING *
        `;
        
        const result = await pool.query(insertQuery, [
          competitionId,
          processedFile.filename,
          processedFile.originalName,
          processedFile.mimeType,
          JSON.stringify([processedFile.url || processedFile.imageUrls.original]),
          processedFile.fileType
        ]);

        console.log('✅ File info saved to database:', result.rows[0]);
        uploadedFiles.push(result.rows[0]);
      } catch (fileError) {
        console.error('Error processing file:', file.originalname, fileError);
        // Continue with other files
      }
    }

    res.status(200).json({
      success: true,
      data: {
        message: t(req, 'media.files_uploaded_successfully', { count: uploadedFiles.length }),
        files: uploadedFiles
      }
    });
  } catch (error) {
    console.error('Upload media error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'media.failed_upload_media')
    });
  }
};

/**
 * @desc    Delete media file from competition
 * @route   DELETE /api/v1/org/competitions/:id/media/:mediaId
 * @access  Private (Organization)
 */
export const deleteCompetitionMedia = async (req, res) => {
  const { id: competitionId, mediaId } = req.params;

  try {
    // Verify competition belongs to organization and get media info
    const mediaQuery = `
      SELECT ui.*, c.organization_id
      FROM uploaded_images ui
      JOIN competitions c ON ui.competition_id = c.id
      WHERE ui.id = $1 AND ui.competition_id = $2 AND c.organization_id = $3
    `;
    
    const mediaResult = await pool.query(mediaQuery, [mediaId, competitionId, req.user.organizationId]);
    
    if (mediaResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: t(req, 'media.media_not_found')
      });
    }

    const mediaFile = mediaResult.rows[0];
    
    // Delete from database
    const deleteQuery = 'DELETE FROM uploaded_images WHERE id = $1';
    await pool.query(deleteQuery, [mediaId]);

    // Delete physical files
    try {
      const imageUrls = JSON.parse(mediaFile.image_urls);
      const uploadsDir = path.join(__dirname, '../../uploads');
      
      Object.values(imageUrls).forEach(url => {
        if (url && typeof url === 'string') {
          const filePath = path.join(uploadsDir, url);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        }
      });
    } catch (fileError) {
      console.error('Error deleting physical files:', fileError);
      // Continue even if file deletion fails
    }

    res.status(200).json({
      success: true,
      data: {
        message: t(req, 'media.media_deleted_successfully')
      }
    });
  } catch (error) {
    console.error('Delete media error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'media.failed_delete_media')
    });
  }
};