CREATE TABLE IF NOT EXISTS users (
 id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
 username VARCHAR(64) COLLATE utf8mb4_bin NOT NULL UNIQUE,
 password_hash VARCHAR(255) CHARACTER SET ascii NOT NULL,
 created_at BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS sessions (
 token_hash CHAR(64) CHARACTER SET ascii PRIMARY KEY,
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 expires_at BIGINT UNSIGNED NOT NULL,
 created_at BIGINT UNSIGNED NOT NULL,
 INDEX sessions_expiry(expires_at),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS sync_heads (
 user_id CHAR(36) CHARACTER SET ascii PRIMARY KEY,
 revision BIGINT UNSIGNED NOT NULL DEFAULT 0,
 state_version INT NOT NULL DEFAULT 1,
 settings JSON NOT NULL,
 settings_updated_at BIGINT UNSIGNED NOT NULL DEFAULT 0,
 updated_at BIGINT UNSIGNED NOT NULL,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS categories (
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 id CHAR(64) CHARACTER SET ascii NOT NULL,
 language CHAR(2) CHARACTER SET ascii NOT NULL,
 parent_id CHAR(64) CHARACTER SET ascii NULL,
 name VARCHAR(80) NOT NULL,
 path TEXT NOT NULL,
 explicit_category BOOLEAN NOT NULL DEFAULT FALSE,
 position INT NOT NULL,
 deleted_at BIGINT UNSIGNED NULL,
 updated_revision BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(user_id,id),
 INDEX categories_parent(user_id,language,parent_id),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY(user_id,parent_id) REFERENCES categories(user_id,id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS cards (
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
 language CHAR(2) CHARACTER SET ascii NOT NULL,
 category_id CHAR(64) CHARACTER SET ascii NOT NULL,
 word VARCHAR(150) NOT NULL,
 meaning VARCHAR(250) NOT NULL,
 pinyin VARCHAR(150) NOT NULL,
 example TEXT NOT NULL,
 translation TEXT NOT NULL,
 position INT NOT NULL,
 deleted_at BIGINT UNSIGNED NULL,
 updated_revision BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(user_id,id),
 INDEX cards_category(user_id,category_id,deleted_at),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
 FOREIGN KEY(user_id,category_id) REFERENCES categories(user_id,id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS review_events (
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
 card_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
 rating ENUM('again','hard','good') NOT NULL,
 reviewed_at BIGINT UNSIGNED NOT NULL,
 deleted_at BIGINT UNSIGNED NULL,
 updated_revision BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(user_id,id),
 INDEX reviews_card(user_id,card_id,reviewed_at),
 FOREIGN KEY(user_id,card_id) REFERENCES cards(user_id,id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS review_retractions (
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 event_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
 updated_revision BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(user_id,event_id),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS category_layouts (
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 language CHAR(2) CHARACTER SET ascii NOT NULL,
 sort_mode ENUM('alpha','manual') NOT NULL,
 order_paths JSON NOT NULL,
 client_updated_at BIGINT UNSIGNED NOT NULL,
 deleted_at BIGINT UNSIGNED NULL,
 PRIMARY KEY(user_id,language),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS login_limits (
 bucket CHAR(64) CHARACTER SET ascii PRIMARY KEY,
 failures INT NOT NULL,
 window_started_at BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB;
