CREATE TABLE IF NOT EXISTS site_settings (
      id VARCHAR(64) PRIMARY KEY,
      site_title VARCHAR(255) NOT NULL,
      tagline TEXT,
      announcement_text TEXT,
      announcement_link TEXT,
      contact_email VARCHAR(255),
      contact_phone VARCHAR(64),
      whatsapp_number VARCHAR(64),
      address TEXT,
      social_instagram VARCHAR(255),
      social_linkedin VARCHAR(255),
      footer_copyright TEXT,
      navigation_items JSON DEFAULT '[]',
      footer_columns JSON DEFAULT '[]',
      is_published BOOLEAN DEFAULT true,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
