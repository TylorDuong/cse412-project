-- Seed / demo data for the Culinary Assistant.
-- Small, hand-written rows used for development and the demo. Bulk recipe data
-- is loaded separately via COPY from the Kaggle CSV (see README setup).
-- Safe to re-run: existing rows are left untouched.

INSERT INTO users (first_name, last_name) VALUES
  ('Demo', 'User')
ON CONFLICT DO NOTHING;

INSERT INTO basket_products (brand, name, quantity, search_term) VALUES
  ('Generic', 'Chicken Breast', '1 lb',  'chicken'),
  ('Generic', 'Olive Oil',      '500 ml','oil'),
  ('Generic', 'White Rice',     '2 lb',  'rice')
ON CONFLICT (brand, name) DO NOTHING;

INSERT INTO user_inventory (user_id, ingredients) VALUES
  (1, ARRAY['chicken','rice','olive oil','garlic','onion','tomatoes','eggs','butter','flour','salt'])
ON CONFLICT (user_id) DO NOTHING;

-- Sample shopping list (only if the user has none yet, so re-running is safe).
INSERT INTO shopping_list_items (user_id, name, added_for, checked)
SELECT 1, v.name, v.added_for, v.checked
FROM (VALUES
  ('Milk', '', FALSE),
  ('Eggs (dozen)', '', FALSE),
  ('Fresh basil', 'Spaghetti Bolognese', FALSE),
  ('Parmesan', 'Spaghetti Bolognese', TRUE)
) AS v(name, added_for, checked)
WHERE NOT EXISTS (SELECT 1 FROM shopping_list_items WHERE user_id = 1);

-- Sample weekly meal plan (only if empty).
INSERT INTO meal_plans (user_id, day, recipe_title, calories)
SELECT 1, v.day, v.recipe_title, v.calories
FROM (VALUES
  ('Monday',    'Lemon Garlic Chicken', 420),
  ('Tuesday',   'Spaghetti Bolognese',  610),
  ('Wednesday', 'Baked Salmon & Rice',  480),
  ('Thursday',  'Veggie Stir Fry',      310),
  ('Friday',    'Beef Tacos',           540)
) AS v(day, recipe_title, calories)
WHERE NOT EXISTS (SELECT 1 FROM meal_plans WHERE user_id = 1);
