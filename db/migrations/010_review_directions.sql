ALTER TABLE review_events
 ADD COLUMN direction ENUM('target-de','de-target') NULL AFTER schedule_version;

UPDATE sync_heads
 SET settings=JSON_SET(settings, '$.legacyDirection',
   CASE WHEN JSON_UNQUOTE(JSON_EXTRACT(settings, '$.direction'))='de-target'
   THEN 'de-target' ELSE 'target-de' END)
 WHERE JSON_EXTRACT(settings, '$.legacyDirection') IS NULL;

CREATE TABLE study_views (
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
 card_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
 direction ENUM('target-de','de-target') NOT NULL,
 viewed_at BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(user_id,id),
 INDEX study_views_card(user_id,card_id,viewed_at),
 FOREIGN KEY(user_id,card_id) REFERENCES cards(user_id,id) ON DELETE CASCADE
) ENGINE=InnoDB;
