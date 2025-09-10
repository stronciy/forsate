-- Create email_notifications table for tracking organization status change notifications
CREATE TABLE IF NOT EXISTS email_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'organization_approved', 'organization_blocked', 'organization_reactivated'
    recipient_email VARCHAR(255) NOT NULL,
    subject TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'bounced'
    error_message TEXT,
    sent_by VARCHAR(255), -- Admin email who triggered the status change
    metadata JSONB, -- Additional data like organization name, reason, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_email_notifications_organization_id ON email_notifications(organization_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_type ON email_notifications(type);
CREATE INDEX IF NOT EXISTS idx_email_notifications_status ON email_notifications(status);
CREATE INDEX IF NOT EXISTS idx_email_notifications_created_at ON email_notifications(created_at);
CREATE INDEX IF NOT EXISTS idx_email_notifications_recipient_email ON email_notifications(recipient_email);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_email_notifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_email_notifications_updated_at
    BEFORE UPDATE ON email_notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_email_notifications_updated_at();

-- Add comments for documentation
COMMENT ON TABLE email_notifications IS 'Tracks email notifications sent for organization status changes';
COMMENT ON COLUMN email_notifications.type IS 'Type of notification: organization_approved, organization_blocked, organization_reactivated';
COMMENT ON COLUMN email_notifications.status IS 'Email delivery status: pending, sent, failed, bounced';
COMMENT ON COLUMN email_notifications.metadata IS 'Additional data stored as JSON (organization name, reason, etc.)';
COMMENT ON COLUMN email_notifications.sent_by IS 'Email of admin who triggered the status change';
