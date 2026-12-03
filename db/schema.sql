-- Schema derived from the Phase 1 ER diagram. Draft: adjust once the dataset is inspected.

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  first_name  TEXT NOT NULL,
  last_name   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipes (
  id                            SERIAL PRIMARY KEY,
  title                         TEXT NOT NULL,
  url                           TEXT,
  meal_type                     TEXT,
  primary_classification        TEXT,
  secondary_classification      TEXT,
  context_dependent_classification TEXT,
  ingredients                   TEXT[],
  ner                           TEXT[],
  instructions                  TEXT,
  energy_kcal_per_serving       NUMERIC,
  protein_g_per_serving         NUMERIC,
  fat_g_per_serving             NUMERIC,
  carbs_g_per_serving           NUMERIC,
  fiber_g_per_serving           NUMERIC,
  sodium_mg_per_serving         NUMERIC,
  nutrition_confidence          TEXT,
  image1                        TEXT
);

CREATE TABLE IF NOT EXISTS ratings (
  rating_id  SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id  INT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  star_count SMALLINT CHECK (star_count BETWEEN 1 AND 5),
  rating_comment TEXT
);

CREATE TABLE IF NOT EXISTS basket_products (
  brand       TEXT NOT NULL,
  name        TEXT NOT NULL,
  quantity    TEXT,
  search_term TEXT,
  raw_name    TEXT,
  image       TEXT,
  PRIMARY KEY (brand, name)
);

CREATE TABLE IF NOT EXISTS user_inventory (
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ingredients TEXT[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (user_id)
);

CREATE TABLE IF NOT EXISTS shopping_lists (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date        DATE NOT NULL,
  ingredients TEXT[] NOT NULL DEFAULT '{}'
);

-- "contains": shopping list <-> basket products <-> recipes
CREATE TABLE IF NOT EXISTS shopping_list_products (
  shopping_list_id INT NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
  brand            TEXT NOT NULL,
  name             TEXT NOT NULL,
  FOREIGN KEY (brand, name) REFERENCES basket_products(brand, name),
  PRIMARY KEY (shopping_list_id, brand, name)
);

-- Per-row shopping list items. Demo-editable: the app does INSERT/UPDATE/DELETE
-- here so you can show live database mutations. (The array-based shopping_lists
-- above models the Phase 1 ER diagram; this flat table is what the UI drives.)
CREATE TABLE IF NOT EXISTS shopping_list_items (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  added_for  TEXT NOT NULL DEFAULT '',
  checked    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Weekly meal-plan entries. Demo-editable: INSERT/DELETE from the Planner screen.
CREATE TABLE IF NOT EXISTS meal_plans (
  id           SERIAL PRIMARY KEY,
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day          TEXT NOT NULL,
  recipe_title TEXT NOT NULL,
  calories     INT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Read-only role for execute_read_only_sql(). Set the password before running in a real environment.
-- DO $$ BEGIN
--   CREATE ROLE culinary_ro LOGIN PASSWORD 'culinary_ro';
-- EXCEPTION WHEN duplicate_object THEN NULL; END $$;
-- GRANT CONNECT ON DATABASE culinary TO culinary_ro;
-- GRANT USAGE ON SCHEMA public TO culinary_ro;
-- GRANT SELECT ON ALL TABLES IN SCHEMA public TO culinary_ro;

-- Indexes for efficient recipe searches
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS recipes_title_trgm_idx
ON recipes USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS recipes_title_order_idx
ON recipes (title, id);
