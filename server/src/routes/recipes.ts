
import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const search = String(req.query.search ?? '');

    const result = await pool.query(
      `SELECT
        id,
        title,
        energy_kcal_per_serving,
        protein_g_per_serving,
        carbs_g_per_serving,
        fat_g_per_serving,
        fiber_g_per_serving,
        sodium_mg_per_serving,
        image1
      FROM recipes
      WHERE title ILIKE $1
      ORDER BY title, id
      LIMIT 50`,
      [`%${search}%`]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Recipe query failed:', error);
    res.status(500).json({
      error: 'Failed to retrieve recipes'
    });
  }
});

export default router;
