-- 064 (v2.16, Denis): keli egzaminatoriai viename protokole - kiekvienas vertina atskirai, protokole rodomas jų balų vidurkis.
-- Federacijai siunčiama ir viso protokolo kopija (federation_protocols) - registre galima atidaryti, koks protokolas buvo išsiųstas.
-- Esami protokolai nekeičiami: pirmą kartą atidarius protokolą, jo egzaminatorius tampa „1“, o esami balai - jo balais (app/exam_protocol.php).
-- Failą galima importuoti ir antrą kartą.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS exam_examiners (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id    INT UNSIGNED NOT NULL,
  sort        SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  name        VARCHAR(120) NULL,
  license     VARCHAR(60) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_eex_event (event_id, sort),
  CONSTRAINT fk_eex_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vieno egzaminatoriaus balas vienam dalyviui vienam stulpeliui (kihon, kata, kumite, x1...)
CREATE TABLE IF NOT EXISTS exam_scores (
  row_id       INT UNSIGNED NOT NULL,
  examiner_id  INT UNSIGNED NOT NULL,
  col          VARCHAR(8) NOT NULL,
  value        VARCHAR(20) NULL,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (row_id, examiner_id, col),
  KEY idx_esc_examiner (examiner_id),
  CONSTRAINT fk_esc_row FOREIGN KEY (row_id) REFERENCES exam_protocol_rows(id) ON DELETE CASCADE,
  CONSTRAINT fk_esc_examiner FOREIGN KEY (examiner_id) REFERENCES exam_examiners(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Federacijai išsiųsto protokolo kopija (antraštė, egzaminatoriai, visi dalyviai su balais) - kokia buvo išsiuntimo metu
CREATE TABLE IF NOT EXISTS federation_protocols (
  event_id       INT UNSIGNED NOT NULL PRIMARY KEY,
  exam_date      DATE NULL,
  title          VARCHAR(190) NULL,
  people         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  passed         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  data           MEDIUMTEXT NULL,
  sent_count     SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  first_sent_at  DATETIME NULL,
  sent_at        DATETIME NULL,
  sent_by        VARCHAR(120) NULL,
  KEY idx_fprot_date (exam_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO db_versija (failas) VALUES ('064_egzaminatoriai.sql');
