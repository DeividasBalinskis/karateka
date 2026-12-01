-- 065 (v2.16, Denis): klubo parduotuvė - kimono, apsaugos ir kt. Prekes, kategorijas ir jų vietą tvarko administratorius
-- (Valdymas → Parduotuvė). Užsakymai - be mokėjimo internetu: treneris susisiekia dėl dydžio, apmokėjimo ir atsiėmimo.
-- Prekė ištrinama „minkštai“ (deleted_at) - ją galima grąžinti. Failą galima importuoti ir antrą kartą.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS shop_categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(80) NOT NULL,
  icon        VARCHAR(16) NULL,
  sort        SMALLINT NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS shop_items (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id  INT UNSIGNED NULL,
  name         VARCHAR(120) NOT NULL,
  summary      VARCHAR(255) NULL,
  description  TEXT NULL,
  price        DECIMAL(8,2) NULL,                  -- tuščia - „Kaina tikslinama“ (į krepšelį dėti negalima)
  old_price    DECIMAL(8,2) NULL,                  -- perbraukta sena kaina (nuolaida)
  sizes        VARCHAR(500) NULL,                  -- dydžiai per kablelį: 110, 120, 130 arba XS, S, M
  stock        ENUM('in', 'order', 'out') NOT NULL DEFAULT 'in',
  photos       TEXT NULL,                          -- nuotraukų failai (JSON sąrašas, pirmoji - pagrindinė), uploads/parduotuve
  is_visible   TINYINT(1) NOT NULL DEFAULT 1,
  is_featured  TINYINT(1) NOT NULL DEFAULT 0,      -- „Rekomenduojame“ - parduotuvės viršuje
  sort         INT NOT NULL DEFAULT 0,
  deleted_at   DATETIME NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NULL,
  KEY idx_shop_items_cat (category_id, sort)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS shop_orders (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  token       VARCHAR(24) NOT NULL,                -- pirkėjo nuoroda į savo užsakymą (be paskyros)
  account_id  INT UNSIGNED NULL,
  name        VARCHAR(120) NOT NULL,
  phone       VARCHAR(40) NULL,
  email       VARCHAR(190) NULL,
  note        TEXT NULL,
  items       MEDIUMTEXT NOT NULL,                 -- [{id, name, size, qty, price}] - kaina užsakymo metu
  total       DECIMAL(9,2) NOT NULL DEFAULT 0,
  status      ENUM('new', 'confirmed', 'paid', 'done', 'cancelled') NOT NULL DEFAULT 'new',
  staff_note  TEXT NULL,
  invoice_id  INT UNSIGNED NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NULL,
  UNIQUE KEY uq_shop_orders_token (token),
  KEY idx_shop_orders_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO db_versija (failas) VALUES ('065_parduotuve.sql');
