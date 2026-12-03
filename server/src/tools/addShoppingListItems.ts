import {pool} from "../db/pool.js";

interface ShoppingListItemInput {
  name: string;
  added_for?: string;
}

// Adds items for the demo user. This is separate from read-only SQL tools so gemini can only add in this scenarito.
export async function addShoppingListItems(items: ShoppingListItemInput[]): Promise<unknown> {
  if (!Array.isArray(items)) {
    return {error: 'Shopping list items should be in Array formmat.'};
  }

  const cleaned = items
    .filter((item) => item && typeof item.name === 'string')
    .map((item) => ({
      name: item.name.trim(),
      added_for: typeof item.added_for === 'string' ? item.added_for.trim() : '',
    }))
    .filter((item) => item.name.length > 0)
    .slice(0, 50);

  if (cleaned.length === 0) {
    return {error: 'At least one valid shopping-list item is required.'};
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const added = [];
    const existing = [];

    // Insert the ingredients into the shopping list and return the list of added and already existing ingredients
    for (const item of cleaned) {
      const result = await client.query(
        `INSERT INTO shopping_list_items (user_id, name, added_for)
         SELECT 1, $1, $2
         WHERE NOT EXISTS (
           SELECT 1
           FROM shopping_list_items
           WHERE user_id = 1 AND lower(name) = lower($1)
         )
         RETURNING id, name, added_for, checked`,
        [item.name, item.added_for],
      );

      if (result.rows.length > 0) {
        added.push(result.rows[0]);
      } else {
        const existingResult = await client.query(
          `SELECT id, name, added_for, checked
           FROM shopping_list_items
           WHERE user_id = 1 AND lower(name) = lower($1)
           LIMIT 1`,
          [item.name],
        );
        if (existingResult.rows.length > 0) existing.push(existingResult.rows[0]);
      }
    }

    await client.query('COMMIT');
    return {added, existing};
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    return {
      error: error instanceof Error ? error.message : 'Could not update the shopping list.',
    };
  } finally {
    client.release();
  }
}
