-- Migration: Add organization type and private person fields
-- This migration adds support for both business organizations and private individuals

-- Add organization type enum
CREATE TYPE organization_type AS ENUM ('business', 'private');

-- Add new fields to organizations table
ALTER TABLE organizations 
ADD COLUMN type organization_type DEFAULT 'business',
ADD COLUMN first_name VARCHAR(100),
ADD COLUMN family_name VARCHAR(100), 
ADD COLUMN national_number VARCHAR(50);

-- Make tax_id optional (it's already nullable)
-- Make legal_name and registration_number optional for private individuals
-- They are already nullable in the schema

-- Add constraints to ensure proper data based on type
ALTER TABLE organizations 
ADD CONSTRAINT check_business_fields 
CHECK (
    (type = 'business' AND name IS NOT NULL) OR
    (type = 'private' AND first_name IS NOT NULL AND family_name IS NOT NULL)
);

-- Add index for better performance
CREATE INDEX idx_organizations_type ON organizations(type);

-- Update existing organizations to be business type
UPDATE organizations SET type = 'business' WHERE type IS NULL;