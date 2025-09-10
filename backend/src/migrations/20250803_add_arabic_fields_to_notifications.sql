-- Migration: Add Arabic fields to notifications table
-- Date: 2025-08-03
-- Description: Add title_ar and content_ar columns to support bilingual notifications

-- Add Arabic title column
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS title_ar VARCHAR(255);

-- Add Arabic content column
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS content_ar TEXT;

-- Add comments for documentation
COMMENT ON COLUMN notifications.title_ar IS 'Arabic version of notification title';
COMMENT ON COLUMN notifications.content_ar IS 'Arabic version of notification content';

-- Update existing notifications with sample Arabic content
UPDATE notifications 
SET 
    title_ar = CASE 
        WHEN title LIKE '%Authentication%' THEN 'مطلوب تسجيل الدخول'
        WHEN title LIKE '%Organization%' THEN 'تحديث المؤسسة'
        WHEN title LIKE '%Competition%' THEN 'تحديث المسابقة'
        WHEN title LIKE '%System%' THEN 'إشعار النظام'
        WHEN title LIKE '%Welcome%' THEN 'مرحباً'
        ELSE title || ' (عربي)'
    END,
    content_ar = CASE 
        WHEN message LIKE '%approved%' THEN 'تم الموافقة على طلبك'
        WHEN message LIKE '%rejected%' THEN 'تم رفض طلبك'
        WHEN message LIKE '%pending%' THEN 'طلبك قيد المراجعة'
        WHEN message LIKE '%login%' THEN 'يرجى تسجيل الدخول'
        WHEN message LIKE '%system%' THEN 'إشعار من النظام'
        ELSE message || ' (النسخة العربية)'
    END
WHERE title_ar IS NULL OR content_ar IS NULL;

-- Create index for better performance on Arabic fields
CREATE INDEX IF NOT EXISTS idx_notifications_title_ar ON notifications(title_ar);
CREATE INDEX IF NOT EXISTS idx_notifications_content_ar ON notifications(content_ar);

COMMIT;