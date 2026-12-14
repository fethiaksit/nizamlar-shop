CREATE TABLE IF NOT EXISTS production_jobs (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 shop_domain VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 shopify_order_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 shopify_line_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 quote_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 paid_event_id BIGINT UNSIGNED NOT NULL,
 status ENUM('payment_confirmed','on_hold','in_production','completed','cancelled') NOT NULL DEFAULT 'payment_confirmed',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_production_line (shop_domain,shopify_order_id,shopify_line_id),
 CONSTRAINT fk_job_quote FOREIGN KEY (quote_id) REFERENCES dtf_quotes(id),
 CONSTRAINT fk_job_paid_event FOREIGN KEY (paid_event_id) REFERENCES shopify_webhook_events(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
