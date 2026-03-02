ALTER TABLE questions
ADD COLUMN IF NOT EXISTS text_hi TEXT;

-- (Optional) if you want to rename existing text to text_en:
-- ALTER TABLE questions RENAME COLUMN text TO text_en;
-- ALTER TABLE questions ADD COLUMN IF NOT EXISTS text_hi TEXT;