-- Add recipient fields to email_logs table
-- Migration: add_email_logs_recipient_fields.sql
-- Date: 2025-01-25

-- Add recipient_name and recipient_type columns if they don't exist
ALTER TABLE email_logs 
ADD COLUMN IF NOT EXISTS recipient_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS recipient_type VARCHAR(20) CHECK (recipient_type IN ('user', 'organization'));

-- Create index for recipient_type
CREATE INDEX IF NOT EXISTS idx_email_logs_recipient_type ON email_logs(recipient_type);

-- Update existing records to set recipient_type based on existing data
UPDATE email_logs 
SET recipient_type = CASE 
    WHEN user_id IS NOT NULL THEN 'user'
    WHEN organization_id IS NOT NULL THEN 'organization'
    ELSE 'user'
END
WHERE recipient_type IS NULL;

-- Update recipient_name from users table
UPDATE email_logs 
SET recipient_name = CONCAT(u.first_name, ' ', u.last_name)
FROM users u 
WHERE email_logs.user_id = u.id 
AND email_logs.recipient_name IS NULL;

-- Update recipient_name from organizations table
UPDATE email_logs 
SET recipient_name = o.name
FROM organizations o 
WHERE email_logs.organization_id = o.id 
AND email_logs.recipient_name IS NULL;

-- Add comments for new columns
COMMENT ON COLUMN email_logs.recipient_name IS 'Name of the email recipient (user full name or organization name)';
COMMENT ON COLUMN email_logs.recipient_type IS 'Type of recipient: user or organization';

-- Email logs recipient fields added successfully