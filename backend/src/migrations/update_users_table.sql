-- Add missing columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
ADD COLUMN IF NOT EXISTS avatar_approved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS email_verification_token VARCHAR(255),
ADD COLUMN IF NOT EXISTS email_verification_expires TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Update password_hash to be NOT NULL if it isn't already
ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
ALTER TABLE users ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE users ALTER COLUMN last_name SET NOT NULL;

-- Create missing indexes
CREATE INDEX IF NOT EXISTS idx_users_email_verification_token ON users(email_verification_token);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_users_avatar_approved ON users(avatar_approved);

-- Check user_sessions table structure
DO $$
BEGIN
    -- Add session_token column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_sessions' AND column_name = 'session_token') THEN
        -- Add column without constraints first
        ALTER TABLE user_sessions ADD COLUMN session_token TEXT;
        
        -- Populate session_token with refresh_token if available, otherwise generate UUID
        UPDATE user_sessions 
        SET session_token = COALESCE(refresh_token, gen_random_uuid()::text) 
        WHERE session_token IS NULL;
        
        -- Now add the constraints
        ALTER TABLE user_sessions ALTER COLUMN session_token SET NOT NULL;
        ALTER TABLE user_sessions ADD CONSTRAINT user_sessions_session_token_unique UNIQUE (session_token);
    END IF;
    
    -- Add user_agent column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_sessions' AND column_name = 'user_agent') THEN
        ALTER TABLE user_sessions ADD COLUMN user_agent TEXT;
    END IF;
    
    -- Add ip_address column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_sessions' AND column_name = 'ip_address') THEN
        ALTER TABLE user_sessions ADD COLUMN ip_address INET;
    END IF;
END $$;

-- Create missing indexes for user_sessions
CREATE INDEX IF NOT EXISTS idx_user_sessions_session_token ON user_sessions(session_token);

-- Add comments for new columns
COMMENT ON COLUMN users.gender IS 'User gender (male, female, other)';
COMMENT ON COLUMN users.avatar_approved IS 'Whether user avatar has been approved by admin';
COMMENT ON COLUMN users.email_verification_token IS 'Token for email verification';
COMMENT ON COLUMN users.email_verification_expires IS 'When email verification token expires';
COMMENT ON COLUMN users.is_active IS 'Whether user account is active';

COMMENT ON COLUMN user_sessions.session_token IS 'JWT session token';
COMMENT ON COLUMN user_sessions.user_agent IS 'User agent string from login';
COMMENT ON COLUMN user_sessions.ip_address IS 'IP address from login';
