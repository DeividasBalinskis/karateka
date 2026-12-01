-- 066 (v2.16, Denis): sąskaitos faktūros - išrašyti, patvirtinti ir išsiųsti (Valdymas → Sąskaitos).
-- Juodraštis numerio neturi; patvirtinus suteikiamas kitas numeris toje serijoje (be tarpų) ir sąskaitos keisti nebegalima.
-- Patvirtintos sąskaitos netrinamos - jas galima tik anuliuoti (numeris lieka). Failą galima importuoti ir antrą kartą.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS invoices (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  series         VARCHAR(10) NULL,
  number         INT UNSIGNED NULL,
  status         ENUM('draft', 'issued', 'cancelled') NOT NULL DEFAULT 'draft',
  issue_date     DATE NULL,
  due_date       DATE NULL,
  buyer_name     VARCHAR(190) NULL,
  buyer_code     VARCHAR(40) NULL,                -- įmonės ar asmens kodas (nebūtina)
  buyer_vat      VARCHAR(40) NULL,                -- PVM mokėtojo kodas (nebūtina)
  buyer_address  VARCHAR(255) NULL,
  buyer_email    VARCHAR(190) NULL,
  member_id      INT UNSIGNED NULL,
  order_id       INT UNSIGNED NULL,               -- parduotuvės užsakymas (shop_orders)
  items          MEDIUMTEXT NULL,                 -- [{text, qty, unit, price}]
  total          DECIMAL(10,2) NOT NULL DEFAULT 0,
  note           TEXT NULL,
  seller         TEXT NULL,                       -- pardavėjo rekvizitai patvirtinimo metu (JSON) - vėliau pakeitus rekvizitus sąskaita nesikeičia
  created_by     INT UNSIGNED NULL,
  issued_by      INT UNSIGNED NULL,
  issued_at      DATETIME NULL,
  sent_at        DATETIME NULL,
  sent_to        VARCHAR(190) NULL,
  cancelled_at   DATETIME NULL,
  cancel_reason  VARCHAR(255) NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NULL,
  UNIQUE KEY uq_invoice_no (series, number),
  KEY idx_invoice_status (status, issue_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO db_versija (failas) VALUES ('066_saskaitos.sql');
