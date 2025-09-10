-- Add test_mode field to email_settings table
-- This allows administrators to configure test mode per email configuration
-- eliminating the need for environment variables

ALTER TABLE email_settings 
ADD COLUMN test_mode BOOLEAN DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN email_settings.test_mode IS 'Enable test mode for this email configuration (emails will be simulated, not actually sent)';

-- Update existing records to set test_mode based on current smtp_host
-- If smtp_host is ethereal.email, set test_mode to true
UPDATE email_settings 
SET test_mode = true 
WHERE smtp_host = 'smtp.ethereal.email';

-- For production safety, ensure all new configurations start in test mode
-- Administrators must explicitly disable test mode for production use
ALTER TABLE email_settings 
ALTER COLUMN test_mode SET DEFAULT true;

COMMENT ON COLUMN email_settings.test_mode IS 'Enable test mode for this email configuration (emails will be simulated, not actually sent). Defaults to true for safety - administrators must explicitly disable for production use';