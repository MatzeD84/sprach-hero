ALTER TABLE sessions ADD COLUMN persistent BOOLEAN NOT NULL DEFAULT TRUE;
CREATE TABLE IF NOT EXISTS passkeys (
 credential_hash CHAR(64) CHARACTER SET ascii PRIMARY KEY,
 credential_id TEXT CHARACTER SET ascii NOT NULL,
 user_id CHAR(36) CHARACTER SET ascii NOT NULL,
 rp_id VARCHAR(253) CHARACTER SET ascii NOT NULL,
 public_key BLOB NOT NULL,
 sign_count BIGINT UNSIGNED NOT NULL,
 transports JSON NOT NULL,
 label VARCHAR(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
 created_at BIGINT UNSIGNED NOT NULL,
 last_used_at BIGINT UNSIGNED NULL,
 INDEX passkeys_user(user_id),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS auth_challenges (
 token_hash CHAR(64) CHARACTER SET ascii PRIMARY KEY,
 challenge VARCHAR(128) CHARACTER SET ascii NOT NULL,
 purpose ENUM('register','login') NOT NULL,
 user_id CHAR(36) CHARACTER SET ascii NULL,
 session_hash CHAR(64) CHARACTER SET ascii NULL,
 label VARCHAR(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL,
 persistent BOOLEAN NOT NULL,
 expires_at BIGINT UNSIGNED NOT NULL,
 INDEX challenges_expiry(expires_at),
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
