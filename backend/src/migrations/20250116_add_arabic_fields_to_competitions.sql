-- Migration: Add Arabic fields to competitions table
-- Date: 2025-01-16
-- Description: Add title_ar, description_ar, prize_title_ar, and prize_description_ar columns to support bilingual competitions

-- Add Arabic title column
ALTER TABLE competitions 
ADD COLUMN IF NOT EXISTS title_ar VARCHAR(255);

-- Add Arabic description column
ALTER TABLE competitions 
ADD COLUMN IF NOT EXISTS description_ar TEXT;

-- Add Arabic prize title column
ALTER TABLE competitions 
ADD COLUMN IF NOT EXISTS prize_title_ar VARCHAR(255);

-- Add Arabic prize description column
ALTER TABLE competitions 
ADD COLUMN IF NOT EXISTS prize_description_ar TEXT;

-- Add comments for documentation
COMMENT ON COLUMN competitions.title_ar IS 'Arabic version of competition title';
COMMENT ON COLUMN competitions.description_ar IS 'Arabic version of competition description';
COMMENT ON COLUMN competitions.prize_title_ar IS 'Arabic version of prize title';
COMMENT ON COLUMN competitions.prize_description_ar IS 'Arabic version of prize description';

-- Create indexes for better performance on Arabic fields
CREATE INDEX IF NOT EXISTS idx_competitions_title_ar ON competitions(title_ar);
CREATE INDEX IF NOT EXISTS idx_competitions_description_ar ON competitions(description_ar);
CREATE INDEX IF NOT EXISTS idx_competitions_prize_title_ar ON competitions(prize_title_ar);
CREATE INDEX IF NOT EXISTS idx_competitions_prize_description_ar ON competitions(prize_description_ar);

COMMIT;