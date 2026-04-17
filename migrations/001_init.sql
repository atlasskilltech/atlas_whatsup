-- Atlas WhatsApp SaaS - Phase 1 schema
-- All tables use the `whats_up_` prefix and utf8mb4 for emoji support.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------------
-- Tenants: one row per business on the platform
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `whats_up_tenants` (
  `id`                       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `business_name`            VARCHAR(191)    NOT NULL,
  `wa_phone_number_id`       VARCHAR(64)     DEFAULT NULL,
  `wa_access_token`          TEXT            DEFAULT NULL,
  `wa_business_account_id`   VARCHAR(64)     DEFAULT NULL,
  `subscription_plan`        ENUM('free','starter','growth','enterprise') NOT NULL DEFAULT 'free',
  `created_at`               TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`               TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tenants_wa_phone_number_id` (`wa_phone_number_id`),
  KEY `idx_tenants_subscription_plan` (`subscription_plan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Users: platform users scoped to a tenant
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `whats_up_users` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tenant_id`      BIGINT UNSIGNED NOT NULL,
  `email`          VARCHAR(191)    NOT NULL,
  `password_hash`  VARCHAR(255)    NOT NULL,
  `full_name`      VARCHAR(191)    NOT NULL,
  `role`           ENUM('admin','agent','viewer') NOT NULL DEFAULT 'agent',
  `is_active`      TINYINT(1)      NOT NULL DEFAULT 1,
  `last_login_at`  TIMESTAMP       NULL DEFAULT NULL,
  `created_at`     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_tenant_id` (`tenant_id`),
  KEY `idx_users_tenant_role` (`tenant_id`,`role`),
  CONSTRAINT `fk_users_tenant_id`
    FOREIGN KEY (`tenant_id`) REFERENCES `whats_up_tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Sessions: backing store for express-mysql-session
-- Schema matches the default expected by express-mysql-session v3.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `whats_up_sessions` (
  `session_id` VARCHAR(128) NOT NULL,
  `expires`    INT UNSIGNED NOT NULL,
  `data`       MEDIUMTEXT   DEFAULT NULL,
  PRIMARY KEY (`session_id`),
  KEY `idx_sessions_expires` (`expires`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
