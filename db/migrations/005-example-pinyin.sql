ALTER TABLE cards
 ADD COLUMN example_pinyin VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' AFTER example;
