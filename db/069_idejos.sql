-- Administratorių nuomonės prie pastovių idėjų ir gido punktų.
CREATE TABLE IF NOT EXISTS club_idea_marks (
  item_key VARCHAR(16) NOT NULL,
  account_id INT UNSIGNED NOT NULL,
  liked TINYINT UNSIGNED NOT NULL DEFAULT 0,
  comment_text VARCHAR(1200) NOT NULL DEFAULT '',
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (item_key,account_id),
  CONSTRAINT fk_club_idea_author FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO db_versija (failas) VALUES ('069_idejos.sql');
