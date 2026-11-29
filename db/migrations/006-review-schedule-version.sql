ALTER TABLE review_events
 ADD COLUMN schedule_version TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER reviewed_at;
