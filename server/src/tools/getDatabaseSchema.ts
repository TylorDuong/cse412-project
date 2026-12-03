// Returns a description of tables/columns/relationships so the LLM knows the exact DB layout.
import {readOnlyPool} from "../db/pool.js";

const COLUMNS_QUERY = `
  SELECT table_name, column_name, data_type, udt_name, is_nullable
  FROM information_schema.columns
  WHERE table_schema = 'public'
  ORDER BY table_name, ordinal_position;`;

// Join table_constraints with key_constraints_usage and constraint_column_usage to map which columns reference which tables so Gemini can understand how the tables are all related
const FOREIGNKEYS_QUERY = `SELECT tc.table_name AS source_table, 
kcu.column_name AS source_column, 
ccu.table_name AS target_table, 
ccu.column_name AS target_column
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
  JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
  ORDER BY tc.table_name, kcu.ordinal_position;`;

export async function getDatabaseSchema(): Promise<unknown> {
  const [colsResult, foreignKeysResult] = await Promise.all([
    readOnlyPool.query(COLUMNS_QUERY),
    readOnlyPool.query(FOREIGNKEYS_QUERY),
  ]);

  return {columns: colsResult.rows, foreignKeys: foreignKeysResult.rows};
}
