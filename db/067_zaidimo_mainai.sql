-- 067 (Dojo): mainai tarp draugų, trys būsenos su mažais žaidimais, papildomų XP kategorija (išjungta).
-- Nieko netrina ir nekeičia, ką vaikai jau turi. Failą galima importuoti ir antrą kartą.
SET NAMES utf8mb4;

-- Ar draugai gali rasti šį kovotoją mainams (0 - ne; vaikas įsijungia pats)
ALTER TABLE game_heroes ADD COLUMN IF NOT EXISTS trades TINYINT(1) NOT NULL DEFAULT 0;

-- Ką vaikas pats padėjo mainams. Tik atliekami dalykai (tikrina app/game_trade.php)
CREATE TABLE IF NOT EXISTS game_offers (
  hero_id     INT UNSIGNED NOT NULL,
  item_key    VARCHAR(40) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (hero_id, item_key),
  CONSTRAINT fk_go_hero FOREIGN KEY (hero_id) REFERENCES game_heroes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mainų prašymai: a_hero duoda a_item ir prašo b_item. Įvyksta tik b_hero sutikus; įrašai lieka kaip žurnalas
CREATE TABLE IF NOT EXISTS game_trades (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  a_hero       INT UNSIGNED NOT NULL,
  b_hero       INT UNSIGNED NOT NULL,
  a_item       VARCHAR(40) NOT NULL,
  b_item       VARCHAR(40) NOT NULL,
  status       ENUM('asked', 'done', 'declined', 'cancelled', 'expired') NOT NULL DEFAULT 'asked',
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  answered_at  DATETIME NULL,
  KEY idx_gt_a (a_hero, status),
  KEY idx_gt_b (b_hero, status),
  CONSTRAINT fk_gt_a FOREIGN KEY (a_hero) REFERENCES game_heroes(id) ON DELETE CASCADE,
  CONSTRAINT fk_gt_b FOREIGN KEY (b_hero) REFERENCES game_heroes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Maži būsenų žaidimai (treniruotė, meditacija, miegas): pradžią ir laiką žino serveris
CREATE TABLE IF NOT EXISTS game_minis (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  hero_id      INT UNSIGNED NOT NULL,
  state        VARCHAR(12) NOT NULL,
  seed         INT UNSIGNED NOT NULL DEFAULT 0,
  started_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at  DATETIME NULL,
  score        SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  stars        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  xp           TINYINT UNSIGNED NOT NULL DEFAULT 0,
  KEY idx_gmi_hero (hero_id, state, finished_at),
  CONSTRAINT fk_gmi_hero FOREIGN KEY (hero_id) REFERENCES game_heroes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Papildomi XP už mažus žaidimus: sava kategorija, išjungta. Įjungiama ir ribojama: Valdymas → Taškai
INSERT IGNORE INTO point_categories (code, name, points, is_active, sort_order) VALUES ('game_bonus', 'Dojo maži žaidimai', 1, 0, 90);

INSERT IGNORE INTO db_versija (failas) VALUES ('067_zaidimo_mainai.sql');
