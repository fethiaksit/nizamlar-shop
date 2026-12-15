CREATE TABLE IF NOT EXISTS homepage_sections (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(128) NOT NULL,
      badge_text VARCHAR(128),
      title TEXT NOT NULL,
      subtitle TEXT,
      rank INT NOT NULL DEFAULT 0,
      is_active BOOLEAN DEFAULT true,
      is_published BOOLEAN DEFAULT true,
      config JSON DEFAULT '{}',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
