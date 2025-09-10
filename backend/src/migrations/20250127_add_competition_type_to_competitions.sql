-- Migration: Add competition_type field to competitions table
-- Date: 2025-01-27
-- Description: Adds ENUM type for competition types (cars, real_estate) and adds competition_type field to competitions table

-- Create ENUM type for competition types
CREATE TYPE competition_type AS ENUM ('cars', 'real_estate');

-- Add competition_type column to competitions table
ALTER TABLE competitions 
ADD COLUMN competition_type competition_type DEFAULT 'cars';

-- Add index for better query performance
CREATE INDEX idx_competitions_type ON competitions(competition_type);

-- Update existing competitions to have a default type (cars)
UPDATE competitions SET competition_type = 'cars' WHERE competition_type IS NULL;