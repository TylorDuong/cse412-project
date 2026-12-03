// Meal planner endpoints — per-row INSERT/DELETE on meal_plans.
import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();
const USER_ID = 1; // single demo user for now

// GET /api/planner -> rows (id, day, recipe_title, calories)
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, day, recipe_title, calories
         FROM meal_plans
        WHERE user_id = $1
        ORDER BY id`,
      [USER_ID],
    );
    res.json(rows);
  } catch (error) {
    console.error('Planner read failed:', error);
    res.status(500).json({ error: 'Failed to load meal plan' });
  }
});

// POST /api/planner { day, recipe_title, calories? } -> INSERT, returns new row.
router.post('/', async (req, res) => {
  const day = typeof req.body?.day === 'string' ? req.body.day.trim() : '';
  const recipeTitle = typeof req.body?.recipe_title === 'string' ? req.body.recipe_title.trim() : '';
  const calories = Number.isFinite(Number(req.body?.calories)) ? Number(req.body.calories) : null;
  if (!day || !recipeTitle) {
    res.status(400).json({ error: 'A day and recipe are required' });
    return;
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO meal_plans (user_id, day, recipe_title, calories)
       VALUES ($1, $2, $3, $4)
       RETURNING id, day, recipe_title, calories`,
      [USER_ID, day, recipeTitle, calories],
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Planner add failed:', error);
    res.status(500).json({ error: 'Failed to add meal' });
  }
});

// DELETE /api/planner/:id -> remove one meal.
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  try {
    await pool.query(
      'DELETE FROM meal_plans WHERE id = $1 AND user_id = $2',
      [id, USER_ID],
    );
    res.json({ ok: true });
  } catch (error) {
    console.error('Planner delete failed:', error);
    res.status(500).json({ error: 'Failed to remove meal' });
  }
});

export default router;
