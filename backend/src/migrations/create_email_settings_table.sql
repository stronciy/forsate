-- Create email_settings table for centralized email configuration management
-- This table supports multi-tenant email configuration per organization

CREATE TABLE IF NOT EXISTS email_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- SMTP Configuration
    smtp_host VARCHAR(255) NOT NULL,
    smtp_port INTEGER NOT NULL DEFAULT 587,
    smtp_secure BOOLEAN DEFAULT FALSE, -- true for 465, false for other ports
    smtp_auth_user VARCHAR(255) NOT NULL,
    smtp_auth_pass TEXT NOT NULL, -- Encrypted password
    
    -- Email Identity
    from_email VARCHAR(255) NOT NULL,
    from_name VARCHAR(255) DEFAULT 'Forsate',
    reply_to_email VARCHAR(255),
    
    -- Security and Connection Settings
    encryption_type VARCHAR(20) DEFAULT 'STARTTLS' CHECK (encryption_type IN ('NONE', 'SSL', 'TLS', 'STARTTLS')),
    verify_ssl BOOLEAN DEFAULT TRUE,
    connection_timeout INTEGER DEFAULT 60000, -- milliseconds
    socket_timeout INTEGER DEFAULT 60000, -- milliseconds
    
    -- Configuration Status
    is_active BOOLEAN DEFAULT TRUE,
    is_default BOOLEAN DEFAULT FALSE, -- Only one default per organization
    last_tested_at TIMESTAMP WITH TIME ZONE,
    test_status VARCHAR(20) DEFAULT 'untested' CHECK (test_status IN ('untested', 'success', 'failed')),
    test_error_message TEXT,
    
    -- Metadata
    created_by UUID REFERENCES organization_users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES organization_users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT unique_default_per_org UNIQUE (organization_id, is_default) DEFERRABLE INITIALLY DEFERRED
);

-- Create partial unique index for default settings (only one default per organization)
CREATE UNIQUE INDEX idx_email_settings_default_per_org 
ON email_settings (organization_id) 
WHERE is_default = TRUE;

-- Create indexes for performance
CREATE INDEX idx_email_settings_organization_id ON email_settings(organization_id);
CREATE INDEX idx_email_settings_active ON email_settings(is_active);
CREATE INDEX idx_email_settings_created_at ON email_settings(created_at);

-- Create trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION update_email_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_email_settings_updated_at
    BEFORE UPDATE ON email_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_email_settings_updated_at();

-- Create function to ensure only one default per organization
CREATE OR REPLACE FUNCTION ensure_single_default_email_setting()
RETURNS TRIGGER AS $$
BEGIN
    -- If setting this as default, unset all other defaults for this organization
    IF NEW.is_default = TRUE THEN
        UPDATE email_settings 
        SET is_default = FALSE 
        WHERE organization_id = NEW.organization_id 
        AND id != NEW.id 
        AND is_default = TRUE;
    END IF;
    
    -- If this is the first setting for an organization, make it default
    IF NOT EXISTS (
        SELECT 1 FROM email_settings 
        WHERE organization_id = NEW.organization_id 
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
        NEW.is_default = TRUE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ensure_single_default_email_setting
    BEFORE INSERT OR UPDATE ON email_settings
    FOR EACH ROW
    EXECUTE FUNCTION ensure_single_default_email_setting();

-- Add comments for documentation
COMMENT ON TABLE email_settings IS 'Centralized email configuration management for multi-tenant organizations';
COMMENT ON COLUMN email_settings.smtp_host IS 'SMTP server hostname or IP address';
COMMENT ON COLUMN email_settings.smtp_port IS 'SMTP server port (25, 465, 587, etc.)';
COMMENT ON COLUMN email_settings.smtp_secure IS 'Use SSL/TLS encryption (true for port 465)';
COMMENT ON COLUMN email_settings.smtp_auth_pass IS 'Encrypted SMTP authentication password';
COMMENT ON COLUMN email_settings.encryption_type IS 'Email encryption method: NONE, SSL, TLS, STARTTLS';
COMMENT ON COLUMN email_settings.is_default IS 'Default email configuration for the organization';
COMMENT ON COLUMN email_settings.test_status IS 'Last test result: untested, success, failed';

-- Create email_logs table for tracking sent emails
CREATE TABLE IF NOT EXISTS email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    email_settings_id UUID REFERENCES email_settings(id) ON DELETE SET NULL,
    
    -- Email Details
    to_email VARCHAR(255) NOT NULL,
    from_email VARCHAR(255) NOT NULL,
    subject TEXT NOT NULL,
    template_name VARCHAR(100),
    language VARCHAR(10) DEFAULT 'en',
    
    -- Delivery Status
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'bounced', 'delivered')),
    message_id VARCHAR(255), -- Provider message ID
    error_message TEXT,
    
    -- Metadata
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Additional data
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes for email_logs
CREATE INDEX idx_email_logs_organization_id ON email_logs(organization_id);
CREATE INDEX idx_email_logs_status ON email_logs(status);
CREATE INDEX idx_email_logs_created_at ON email_logs(created_at);
CREATE INDEX idx_email_logs_to_email ON email_logs(to_email);
CREATE INDEX idx_email_logs_template_name ON email_logs(template_name);

-- Add comments for email_logs
COMMENT ON TABLE email_logs IS 'Log of all emails sent through the system for tracking and debugging';
COMMENT ON COLUMN email_logs.status IS 'Email delivery status: pending, sent, failed, bounced, delivered';
COMMENT ON COLUMN email_logs.metadata IS 'Additional email data stored as JSON';

-- Insert default email settings for existing organizations (migration data)
-- This will be populated during migration with current environment variable values
