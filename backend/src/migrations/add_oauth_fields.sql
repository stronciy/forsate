-- Add OAuth and profile completion fields to users table
-- Migration: add_oauth_fields.sql

-- Add OAuth provider fields
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS social_provider VARCHAR(50),
ADD COLUMN IF NOT EXISTS social_provider_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS profile_complete BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'other'));

-- Make password_hash nullable for OAuth users
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- Add indexes for OAuth fields
CREATE INDEX IF NOT EXISTS idx_users_social_provider ON users(social_provider);
CREATE INDEX IF NOT EXISTS idx_users_social_provider_id ON users(social_provider_id);
CREATE INDEX IF NOT EXISTS idx_users_profile_complete ON users(profile_complete);

-- Add unique constraint for social provider combination
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_social_unique 
ON users(social_provider, social_provider_id) 
WHERE social_provider IS NOT NULL AND social_provider_id IS NOT NULL;

-- Add comments for new fields
COMMENT ON COLUMN users.social_provider IS 'OAuth provider name (google, facebook, etc.)';
COMMENT ON COLUMN users.social_provider_id IS 'Unique ID from OAuth provider';
COMMENT ON COLUMN users.profile_complete IS 'Whether user has completed their profile after OAuth registration';
COMMENT ON COLUMN users.date_of_birth IS 'User date of birth';
COMMENT ON COLUMN users.gender IS 'User gender (male, female, other)';

-- Update existing users to have profile_complete = true if they have all required fields
UPDATE users 
SET profile_complete = true 
WHERE password_hash IS NOT NULL 
  AND first_name IS NOT NULL 
  AND last_name IS NOT NULL 
  AND email IS NOT NULL
  AND social_provider IS NULL;

-- Function to check if user profile is complete
CREATE OR REPLACE FUNCTION is_user_profile_complete(user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    user_record RECORD;
    required_fields_complete BOOLEAN := true;
BEGIN
    SELECT * INTO user_record FROM users WHERE id = user_id;
    
    IF NOT FOUND THEN
        RETURN false;
    END IF;
    
    -- Check required fields
    IF user_record.first_name IS NULL OR user_record.first_name = '' THEN
        required_fields_complete := false;
    END IF;
    
    IF user_record.last_name IS NULL OR user_record.last_name = '' THEN
        required_fields_complete := false;
    END IF;
    
    IF user_record.email IS NULL OR user_record.email = '' THEN
        required_fields_complete := false;
    END IF;
    
    -- For OAuth users, only basic fields are required (phone and date_of_birth are optional)
    -- For regular users, check additional required fields
    IF user_record.social_provider IS NULL THEN
        IF user_record.phone IS NULL OR user_record.phone = '' THEN
            required_fields_complete := false;
        END IF;
        
        IF user_record.date_of_birth IS NULL THEN
            required_fields_complete := false;
        END IF;
    END IF;
    
    RETURN required_fields_complete;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION is_user_profile_complete(UUID) IS 'Checks if user profile has all required fields completed';

-- Trigger to automatically update profile_complete status
CREATE OR REPLACE FUNCTION update_profile_complete_status()
RETURNS TRIGGER AS $$
BEGIN
    NEW.profile_complete := is_user_profile_complete(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_profile_complete
    BEFORE INSERT OR UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_profile_complete_status();

COMMENT ON TRIGGER trigger_update_profile_complete ON users IS 'Automatically updates profile_complete status when user data changes';
