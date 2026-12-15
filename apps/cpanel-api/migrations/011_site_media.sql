CREATE TABLE IF NOT EXISTS site_media (
      id VARCHAR(64) PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      file_name VARCHAR(255) NOT NULL,
      file_url TEXT NOT NULL,
      file_type VARCHAR(64) NOT NULL,
      mime_type VARCHAR(128),
      file_size INT DEFAULT 0,
      category VARCHAR(64) DEFAULT 'product',
      is_public BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
