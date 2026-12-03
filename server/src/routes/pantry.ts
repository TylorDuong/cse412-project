// Pantry endpoints — read/write the demo user's inventory (user_inventory.ingredients).
// Adding/removing an item is a live UPDATE on the array, so the demo shows real
// database mutations.
import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();
const USER_ID = 1; // single demo user for now

// GET /api/pantry -> { ingredients: string[] }
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT ingredients FROM user_inventory WHERE user_id = $1',
      [USER_ID],
    );
    res.json({ ingredients: rows[0]?.ingredients ?? [] });
  } catch (error) {
    console.error('Pantry read failed:', error);
    res.status(500).json({ error: 'Failed to load pantry' });
  }
});

// POST /api/pantry { item } -> append (deduped) and return the updated list
router.post('/', async (req, res) => {
  const item = typeof req.body?.item === 'string' ? req.body.item.trim().toLowerCase() : '';
  if (!item) {
    res.status(400).json({ error: 'An item name is required' });
    return;
  }
  try {
    // Upsert the row, then add the item only if it isn't already present.
    const { rows } = await pool.query(
      `INSERT INTO user_inventory (user_id, ingredients) VALUES ($1, ARRAY[$2])
       ON CONFLICT (user_id) DO UPDATE
         SET ingredients = CASE
           WHEN user_inventory.ingredients @> ARRAY[$2]
             THEN user_inventory.ingredients
           ELSE array_append(user_inventory.ingredients, $2)
         END
       RETURNING ingredients`,
      [USER_ID, item],
    );
    res.json({ ingredients: rows[0].ingredients });
  } catch (error) {
    console.error('Pantry add failed:', error);
    res.status(500).json({ error: 'Failed to add item' });
  }
});

// DELETE /api/pantry/:item -> remove and return the updated list
router.delete('/:item', async (req, res) => {
  const item = String(req.params.item).trim().toLowerCase();
  try {
    const { rows } = await pool.query(
      `UPDATE user_inventory
         SET ingredients = array_remove(ingredients, $2)
       WHERE user_id = $1
       RETURNING ingredients`,
      [USER_ID, item],
    );
    res.json({ ingredients: rows[0]?.ingredients ?? [] });
  } catch (error) {
    console.error('Pantry remove failed:', error);
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

export default router;
