ALTER TABLE cards MODIFY COLUMN card_kind ENUM('vocabulary','dialogue','grammar') NOT NULL DEFAULT 'vocabulary', ADD COLUMN grammar_topic VARCHAR(80) NULL;
