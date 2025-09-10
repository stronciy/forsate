-- Add unique constraint to prevent duplicate email settings per organization
-- This ensures only one email configuration can exist per organization

-- First, clean up any existing duplicates (should already be done)
DELETE FROM email_settings 
WHERE id NOT IN (
    SELECT DISTINCT ON (COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid)) id
    FROM email_settings 
    ORDER BY COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid), created_at DESC
);

-- Add unique constraint to prevent duplicate email settings per organization
-- Use partial unique indexes to handle NULL values properly

-- Create unique index for non-null organization_id
CREATE UNIQUE INDEX IF NOT EXISTS unique_email_settings_per_organization 
ON email_settings (organization_id) 
WHERE organization_id IS NOT NULL;

-- Create unique index for global settings (NULL organization_id)
-- This ensures only one global email setting can exist
CREATE UNIQUE INDEX IF NOT EXISTS unique_global_email_settings 
ON email_settings ((1)) 
WHERE organization_id IS NULL;

-- Update the trigger to ensure is_default is always true for the single record
CREATE OR REPLACE FUNCTION ensure_single_email_setting_per_org()
RETURNS TRIGGER AS $$
BEGIN
    -- Since we only allow one record per organization, it should always be default and active
    NEW.is_default = TRUE;
    NEW.is_active = TRUE;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Replace the existing trigger
DROP TRIGGER IF EXISTS ensure_single_default_email_setting ON email_settings;
CREATE TRIGGER ensure_single_email_setting_per_org_trigger
    BEFORE INSERT OR UPDATE ON email_settings
    FOR EACH ROW
    EXECUTE FUNCTION ensure_single_email_setting_per_org();

-- Add comment to the indexes
COMMENT ON INDEX unique_email_settings_per_organization IS 'Ensures only one email configuration per organization';
COMMENT ON INDEX unique_global_email_settings IS 'Ensures only one global email configuration';