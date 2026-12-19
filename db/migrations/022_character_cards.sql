ALTER TABLE cards MODIFY COLUMN card_kind ENUM('vocabulary','dialogue','grammar','character') NOT NULL DEFAULT 'vocabulary';
