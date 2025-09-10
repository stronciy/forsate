-- Migration: Add metadata column to competitions table
-- Date: 2025-01-16
-- Description: Add JSONB metadata column to competitions table for storing additional competition data like categories

BEGIN;

-- Add metadata column to competitions table
ALTER TABLE competitions 
ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;

-- Add comment to the column
COMMENT ON COLUMN competitions.metadata IS 'JSON metadata for storing additional competition information like category, tags, etc.';

-- Create GIN index for efficient JSON queries
CREate INDEX idx_competitions_metadata ON competitions USING GIN (metadata);

-- Update existing competitions with default metadata
UPDATE competitions 
SET metadata = '{"category": "general"}'::jsonb 
WHERE metadata IS NULL OR metadata = '{}'::jsonb;

COMMIT;

-- Verification
SELECT 'metadata column added successfully' as status;
SELECT COUNT(*) as competitions_with_metadata FROM competitions WHERE metadata IS NOT NULL;