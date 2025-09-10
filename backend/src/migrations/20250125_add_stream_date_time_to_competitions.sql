-- Migration: Add stream_date_time column to competitions table
-- Date: 2025-01-25
-- Description: Add stream_date_time column to competitions table for storing live stream date and time

BEGIN;

-- Add stream_date_time column to competitions table
ALTER TABLE competitions 
ADD COLUMN stream_date_time TIMESTAMP WITH TIME ZONE;

-- Add comment to the column
COMMENT ON COLUMN competitions.stream_date_time IS 'Date and time when the live stream is scheduled to start';

COMMIT;

-- Verification
SELECT 'stream_date_time column added successfully' as status;
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'competitions' AND column_name = 'stream_date_time';