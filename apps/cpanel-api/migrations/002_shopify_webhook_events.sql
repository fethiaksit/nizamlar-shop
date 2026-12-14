CREATE TABLE IF NOT EXISTS shopify_webhook_events (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 shop_domain VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 event_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 topic VARCHAR(100) NOT NULL,
 payload_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 processing_status ENUM('received','processed','failed','ignored') NOT NULL DEFAULT 'received',
 received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 processed_at TIMESTAMP NULL DEFAULT NULL,
 UNIQUE KEY uq_shop_event (shop_domain,event_id),
 KEY ix_webhook_status (processing_status,received_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
