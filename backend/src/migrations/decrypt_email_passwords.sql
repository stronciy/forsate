-- Migration to decrypt existing base64-encoded email passwords
-- This migration converts encrypted passwords back to plain text

-- Function to decrypt base64-encoded passwords
CREATE OR REPLACE FUNCTION simple_decrypt(encoded_text TEXT)
RETURNS TEXT AS $$
BEGIN
    -- Check if the text is base64 encoded by trying to decode it
    -- If it fails, return the original text (already plain text)
    BEGIN
        RETURN convert_from(decode(encoded_text, 'base64'), 'UTF8');
    EXCEPTION
        WHEN OTHERS THEN
            -- If decoding fails, assume it's already plain text
            RETURN encoded_text;
    END;
END;
$$ LANGUAGE plpgsql;

-- Update all existing email settings to decrypt passwords
UPDATE email_settings 
SET smtp_auth_pass = simple_decrypt(smtp_auth_pass),
    updated_at = CURRENT_TIMESTAMP
WHERE smtp_auth_pass IS NOT NULL 
  AND smtp_auth_pass != '';

-- Add a comment to track this migration
COMMENT ON TABLE email_settings IS 'Email settings table - passwords decrypted';

-- Drop the decrypt function as it's no longer needed
DROP FUNCTION IF EXISTS simple_decrypt(TEXT);

-- Log the migration completion
DO $$
BEGIN
    RAISE NOTICE 'Email password decryption migration completed at %', CURRENT_TIMESTAMP;
END
$$;