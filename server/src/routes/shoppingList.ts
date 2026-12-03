// Shopping list endpoints — per-row INSERT/UPDATE/DELETE on shopping_list_items.
import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();
const USER_ID = 1; // single demo user for now

// GET /api/shopping-list -> rows (id, name, added_for, checked)
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, added_for, checked
         FROM shopping_list_items
        WHERE user_id = $1
        ORDER BY id`,
      [USER_ID],
    );
    res.json(rows);
  } catch (error) {
    console.error('Shopping list read failed:', error);
    res.status(500).json({ error: 'Failed to load shopping list' });
  }
});

// POST /api/shopping-list { name, added_for? } -> INSERT, returns the new row.
// Skips duplicates (case-insensitive) and returns the existing row instead.
router.post('/', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const addedFor = typeof req.body?.added_for === 'string' ? req.body.added_for.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'An item name is required' });
    return;
  }
  try {
    const existing = await pool.query(
      `SELECT id, name, added_for, checked FROM shopping_list_items
        WHERE user_id = $1 AND lower(name) = lower($2) LIMIT 1`,
      [USER_ID, name],
    );
    if (existing.rows.length) {
      res.json(existing.rows[0]);
      return;
    }
    const { rows } = await pool.query(
      `INSERT INTO shopping_list_items (user_id, name, added_for)
       VALUES ($1, $2, $3)
       RETURNING id, name, added_for, checked`,
      [USER_ID, name, addedFor],
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Shopping list add failed:', error);
    res.status(500).json({ error: 'Failed to add item' });
  }
});

// PATCH /api/shopping-list/:id { checked } -> UPDATE the checked flag.
router.patch('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const checked = Boolean(req.body?.checked);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  try {
    const { rows } = await pool.query(
      `UPDATE shopping_list_items SET checked = $3
        WHERE id = $1 AND user_id = $2
        RETURNING id, name, added_for, checked`,
      [id, USER_ID, checked],
    );
    if (!rows.length) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Shopping list update failed:', error);
    res.status(500).json({ error: 'Failed to update item' });
  }
});

// POST /api/shopping-list/clear-checked -> DELETE all checked items.
router.post('/clear-checked', async (_req, res) => {
  try {
    await pool.query(
      'DELETE FROM shopping_list_items WHERE user_id = $1 AND checked = TRUE',
      [USER_ID],
    );
    res.json({ ok: true });
  } catch (error) {
    console.error('Shopping list clear failed:', error);
    res.status(500).json({ error: 'Failed to clear checked items' });
  }
});

// DELETE /api/shopping-list/:id -> remove one item.
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  try {
    await pool.query(
      'DELETE FROM shopping_list_items WHERE id = $1 AND user_id = $2',
      [id, USER_ID],
    );
    res.json({ ok: true });
  } catch (error) {
    console.error('Shopping list delete failed:', error);
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

export default router;
