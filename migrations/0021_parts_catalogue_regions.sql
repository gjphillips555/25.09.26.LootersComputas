-- Add scalable catalogue classification and regional sourcing support.
ALTER TABLE looters_auto_parts ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Other';
ALTER TABLE looters_auto_parts ADD COLUMN IF NOT EXISTS source_region text NOT NULL DEFAULT 'New Zealand';
CREATE INDEX IF NOT EXISTS looters_auto_parts_region_category_idx ON looters_auto_parts(status,source_region,category,created_at DESC);
