-- Add prize_documents column to competitions table
-- This column stores documents related to the prize as JSONB array

ALTER TABLE competitions 
ADD COLUMN IF NOT EXISTS prize_documents JSONB DEFAULT '[]';

-- Add comment to the column
COMMENT ON COLUMN competitions.prize_documents IS 'Documents related to the prize stored as JSONB array';