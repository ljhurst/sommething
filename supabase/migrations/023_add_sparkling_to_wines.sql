-- Migration 023: Make sparkling independent of a wine's colour
-- Sparkling used to be one of the wine types, so a sparkling red or rosé
-- could not be recorded. It is now a flag on the wine, and the type column
-- holds the colour only. Existing sparkling wines had no colour, so they
-- become white and sparkling; edit them to set the real colour.
--
-- The 'sparkling' value stays in the wine_type enum, unused: Postgres cannot
-- drop an enum value without rebuilding the type.

ALTER TABLE wines
  ADD COLUMN sparkling BOOLEAN NOT NULL DEFAULT false;

UPDATE wines
  SET sparkling = true, type = 'white'
  WHERE type = 'sparkling';
