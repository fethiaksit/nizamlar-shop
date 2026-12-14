CREATE TABLE IF NOT EXISTS dtf_quotes (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
 asset_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 pricing_rule_id BIGINT UNSIGNED NOT NULL,
 product_type ENUM('ready_to_press','custom_dtf','gang_sheet','dtf_bundle') NOT NULL,
 currency_code CHAR(3) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 quantity INT UNSIGNED NOT NULL,
 total_minor BIGINT UNSIGNED NOT NULL,
 quote_snapshot JSON NOT NULL,
 expires_at DATETIME NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_quote_asset FOREIGN KEY (asset_id) REFERENCES design_assets(id),
 CONSTRAINT fk_quote_rule FOREIGN KEY (pricing_rule_id) REFERENCES dtf_pricing_rules(id),
 CONSTRAINT chk_quote_quantity CHECK (quantity BETWEEN 1 AND 10000),
 CONSTRAINT chk_quote_total CHECK (total_minor > 0),
 CONSTRAINT chk_quote_currency CHECK (currency_code IN ('TRY','USD')),
 KEY ix_quote_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
