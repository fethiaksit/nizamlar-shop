CREATE TABLE IF NOT EXISTS garment_display_config (
      id VARCHAR(64) PRIMARY KEY,
      product_id VARCHAR(128),
      product_handle VARCHAR(255),
      name VARCHAR(255) NOT NULL,
      garment_kind VARCHAR(64) NOT NULL DEFAULT 'tee',
      colour VARCHAR(32) NOT NULL DEFAULT '#232528',
      show_nizamlar_logo BOOLEAN DEFAULT true,
      logo_scale DECIMAL(16,6) DEFAULT 0.22,
      logo_pos_x DECIMAL(16,6) DEFAULT 0.35,
      logo_pos_y DECIMAL(16,6) DEFAULT 0.58,
      logo_style VARCHAR(64) DEFAULT 'screenprint',
      model_3d_file TEXT DEFAULT '/models/nizamlar-tee.glb',
      rank INT NOT NULL DEFAULT 0,
      is_active BOOLEAN DEFAULT true,
      is_published BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
