CREATE TABLE IF NOT EXISTS animals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  age INTEGER,
  sex TEXT,
  breed TEXT,
  height_cm REAL,
  weight_kg REAL,
  microchip_number TEXT,
  antecedents TEXT,
  treatments TEXT,
  notes TEXT,
  species TEXT,
  default_weight_unit TEXT DEFAULT 'kg',
  birth_date TEXT,
  death_date TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS weights (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL,
  date TEXT NOT NULL DEFAULT (date('now')),
  weight_kg REAL NOT NULL,
  weight_unit TEXT NOT NULL DEFAULT 'kg',
  FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vaccinations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL,
  vaccine_name TEXT NOT NULL,
  date TEXT NOT NULL,
  notes TEXT,
  FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL,
  filename TEXT NOT NULL,
  original_name TEXT,
  mime_type TEXT,
  is_profile INTEGER NOT NULL DEFAULT 0,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
);

-- Triggers to update updated_at on animals
CREATE TRIGGER IF NOT EXISTS trg_animals_updated_at
AFTER UPDATE ON animals
FOR EACH ROW
BEGIN
  UPDATE animals SET updated_at = CURRENT_TIMESTAMP WHERE id = OLD.id;
END;
