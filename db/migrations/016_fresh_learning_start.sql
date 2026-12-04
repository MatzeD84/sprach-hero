-- One-time learning-data cleanup explicitly requested for this release.
-- Accounts, passkeys, sessions and general settings remain intact.
START TRANSACTION;
DELETE FROM review_events;
DELETE FROM review_retractions;
DELETE FROM study_views;
DELETE FROM reset_actions;
DELETE FROM import_runs;
DELETE FROM cards;
DELETE FROM category_layouts;
DELETE FROM categories ORDER BY CHAR_LENGTH(path) DESC;
UPDATE sync_heads SET revision=GREATEST(revision,1)+1, data_generation=UUID(), updated_at=CAST(UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000 AS UNSIGNED);
COMMIT;
