-- Populate default email settings for existing organizations
-- This migration creates default email configurations based on current environment variables

-- No encryption function needed - passwords stored in plain text

-- Insert default email settings for all existing organizations
INSERT INTO email_settings (
    organization_id,
    smtp_host,
    smtp_port,
    smtp_secure,
    smtp_auth_user,
    smtp_auth_pass,
    from_email,
    from_name,
    encryption_type,
    is_active,
    is_default,
    created_at,
    updated_at
)
SELECT 
    o.id as organization_id,
    COALESCE(
        NULLIF(current_setting('email.host', true), ''),
        'mail.totalflow.com.ua'
    ) as smtp_host,
    COALESCE(
        NULLIF(current_setting('email.port', true), '')::integer,
        465
    ) as smtp_port,
    COALESCE(
        NULLIF(current_setting('email.secure', true), '') = 'true',
        true
    ) as smtp_secure,
    COALESCE(
        NULLIF(current_setting('email.user', true), ''),
        'noreply@totalflow.com.ua'
    ) as smtp_auth_user,
    COALESCE(
        NULLIF(current_setting('email.pass', true), ''),
        'default_password'
    ) as smtp_auth_pass,
    COALESCE(
        NULLIF(current_setting('email.from', true), ''),
        'noreply@forsate.com'
    ) as from_email,
    COALESCE(o.name, 'Forsate') as from_name,
    CASE 
        WHEN COALESCE(NULLIF(current_setting('email.port', true), '')::integer, 465) = 465 THEN 'SSL'
        ELSE 'STARTTLS'
    END as encryption_type,
    true as is_active,
    true as is_default,
    CURRENT_TIMESTAMP as created_at,
    CURRENT_TIMESTAMP as updated_at
FROM organizations o
WHERE o.status = 'active'
AND NOT EXISTS (
    SELECT 1 FROM email_settings es 
    WHERE es.organization_id = o.id
);

-- Create a fallback global email setting (for system emails)
-- This will be used when no organization-specific setting is available
INSERT INTO email_settings (
    organization_id,
    smtp_host,
    smtp_port,
    smtp_secure,
    smtp_auth_user,
    smtp_auth_pass,
    from_email,
    from_name,
    encryption_type,
    is_active,
    is_default,
    created_at,
    updated_at
)
SELECT 
    NULL, -- Global setting (no specific organization)
    'mail.totalflow.com.ua',
    465,
    true,
    'noreply@totalflow.com.ua',
    'P@ssw0rd!@#',
    'noreply@forsate.com',
    'Forsate Platform',
    'SSL',
    true,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1 FROM email_settings 
    WHERE organization_id IS NULL
);

-- Update existing organizations to have proper email settings
UPDATE organizations 
SET updated_at = CURRENT_TIMESTAMP 
WHERE id IN (
    SELECT DISTINCT organization_id 
    FROM email_settings 
    WHERE organization_id IS NOT NULL
);

-- Clean up the temporary encryption function
DROP FUNCTION IF EXISTS simple_encrypt(TEXT);

-- Verify the migration
DO $$
DECLARE
    org_count INTEGER;
    settings_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO org_count FROM organizations WHERE status = 'active';
    SELECT COUNT(*) INTO settings_count FROM email_settings WHERE organization_id IS NOT NULL;
    
    RAISE NOTICE 'Migration completed:';
    RAISE NOTICE '  Active organizations: %', org_count;
    RAISE NOTICE '  Email settings created: %', settings_count;
    RAISE NOTICE '  Global setting created: %', (SELECT COUNT(*) FROM email_settings WHERE organization_id IS NULL);
    
    IF settings_count < org_count THEN
        RAISE WARNING 'Some organizations may not have email settings configured!';
    END IF;
END $$;

-- Create view for easy email settings lookup
CREATE OR REPLACE VIEW v_organization_email_settings AS
SELECT 
    o.id as organization_id,
    o.name as organization_name,
    o.email as organization_email,
    es.id as email_settings_id,
    es.smtp_host,
    es.smtp_port,
    es.smtp_secure,
    es.smtp_auth_user,
    es.from_email,
    es.from_name,
    es.encryption_type,
    es.is_active,
    es.is_default,
    es.last_tested_at,
    es.test_status,
    es.created_at as settings_created_at,
    es.updated_at as settings_updated_at
FROM organizations o
LEFT JOIN email_settings es ON o.id = es.organization_id AND es.is_default = true
WHERE o.status = 'active';

COMMENT ON VIEW v_organization_email_settings IS 'View combining organization info with their default email settings';

-- Grant necessary permissions (adjust as needed for your user roles)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON email_settings TO dream_draw_user;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON email_logs TO dream_draw_user;
-- GRANT SELECT ON v_organization_email_settings TO dream_draw_user;
