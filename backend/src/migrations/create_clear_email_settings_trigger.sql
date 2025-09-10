-- Create trigger to clear all email_settings records before inserting new ones
-- This ensures only one email configuration exists in the table at any time

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS ensure_single_email_setting_per_org_trigger ON email_settings;
DROP FUNCTION IF EXISTS ensure_single_email_setting_per_org();

-- Create function to clear all records before insert
CREATE OR REPLACE FUNCTION clear_email_settings_before_insert()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete all existing records before inserting new one
    DELETE FROM email_settings;
    
    -- Ensure the new record is set as default and active
    NEW.is_default = TRUE;
    NEW.is_active = TRUE;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger that fires before INSERT
CREATE TRIGGER clear_email_settings_before_insert_trigger
    BEFORE INSERT ON email_settings
    FOR EACH ROW
    EXECUTE FUNCTION clear_email_settings_before_insert();

-- Create function to prevent multiple records on UPDATE
CREATE OR REPLACE FUNCTION prevent_multiple_email_settings_on_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Ensure the updated record remains as default and active
    NEW.is_default = TRUE;
    NEW.is_active = TRUE;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for UPDATE to maintain single record constraint
CREATE TRIGGER prevent_multiple_email_settings_on_update_trigger
    BEFORE UPDATE ON email_settings
    FOR EACH ROW
    EXECUTE FUNCTION prevent_multiple_email_settings_on_update();

-- Add comment
COMMENT ON FUNCTION clear_email_settings_before_insert() IS 'Clears all email_settings records before inserting new one to ensure only one record exists';
COMMENT ON FUNCTION prevent_multiple_email_settings_on_update() IS 'Maintains single record constraint during updates';