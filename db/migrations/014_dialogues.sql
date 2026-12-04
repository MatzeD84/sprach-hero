ALTER TABLE cards ADD COLUMN card_kind ENUM('vocabulary','dialogue') NOT NULL DEFAULT 'vocabulary', ADD COLUMN dialogue_data JSON NULL;
