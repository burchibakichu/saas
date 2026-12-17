-- New listings now wait for admin approval. Existing listings stay approved.
ALTER TABLE listings ALTER COLUMN status SET DEFAULT 'pending';
