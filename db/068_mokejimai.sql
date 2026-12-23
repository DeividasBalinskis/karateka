-- Sąskaitos adresatas nustatomas aiškiai. Senų PDF pagal el. paštą nesusiejame.
SET NAMES utf8mb4;

ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS payer_account_id INT UNSIGNED NULL,
  ADD COLUMN IF NOT EXISTS ledger_by INT UNSIGNED NULL,
  ADD COLUMN IF NOT EXISTS period_start DATE NULL,
  ADD INDEX IF NOT EXISTS ix_invoice_family (payer_account_id, status, due_date);

-- Užšaldytas lankomumo skaičiavimas. Vieno mėnesio pakartojimas neapmokestina antrą kartą.
CREATE TABLE IF NOT EXISTS invoice_charges (
  invoice_id INT UNSIGNED NOT NULL,
  member_id INT UNSIGNED NOT NULL,
  group_id INT UNSIGNED NOT NULL,
  period_start DATE NOT NULL,
  basis ENUM('attendance','fixed') NOT NULL DEFAULT 'attendance',
  visits INT UNSIGNED NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  cap DECIMAL(10,2) NULL,
  amount DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (invoice_id, member_id),
  active TINYINT UNSIGNED NULL DEFAULT 1,
  UNIQUE KEY uq_fee_once (member_id, group_id, period_start, active),
  CONSTRAINT fk_month_draft FOREIGN KEY(invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Įplaukų netriname. Klaidos taisymas palieka laiką, paaiškinimą ir atsakingą asmenį.
CREATE TABLE IF NOT EXISTS invoice_payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT UNSIGNED NOT NULL,
  paid_on DATE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  reference VARCHAR(96) NOT NULL,
  created_by INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  voided_at DATETIME NULL,
  voided_by INT UNSIGNED NULL,
  void_reason VARCHAR(255) NULL,
  active_reference VARCHAR(96) AS (IF(voided_at IS NULL, reference, NULL)) STORED,
  UNIQUE KEY uq_transfer (active_reference),
  KEY ix_receipts (invoice_id, voided_at),
  CONSTRAINT fk_payment_invoice FOREIGN KEY(invoice_id) REFERENCES invoices(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bendras administratorių pasiruošimo sąrašas. Kiekvienas punktas saugomas atskirai.
CREATE TABLE IF NOT EXISTS club_checks (
  item_key VARCHAR(40) NOT NULL PRIMARY KEY,
  revision CHAR(64) NOT NULL,
  checked_by INT UNSIGNED NOT NULL,
  checked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tik spaudos fonas ir laukų padėtys. PSD ir dalyvių kopijos čia nesaugomos.
CREATE TABLE IF NOT EXISTS club_certificate (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  artwork MEDIUMTEXT CHARACTER SET ascii NOT NULL,
  fields TEXT NOT NULL,
  updated_by INT UNSIGNED NOT NULL,
  revision INT UNSIGNED NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO db_versija (failas) VALUES ('068_mokejimai.sql');
