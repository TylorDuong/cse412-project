import {readOnlyPool} from "../db/pool.js";

const QUERY = `SELECT DISTINCT value, source
  FROM (
    SELECT unnest(ingredients) AS value, 'ingredient' AS source FROM recipes
    UNION ALL
    SELECT unnest(ner) AS value, 'named entity' AS source FROM recipes
    UNION ALL
    SELECT meal_type AS value, 'meal type' AS source FROM recipes
    UNION ALL
    SELECT primary_classification AS value, 'classification' AS source FROM recipes
  ) all_values
  WHERE value ILIKE $1
  ORDER BY value
  LIMIT 20;`;

export async function findCanonicalEntities(terms: string[]): Promise<unknown> {
  if (!Array.isArray(terms)) {
    return {error: "The user terms must be in an array."};
  }

  const uniqueUserTerms = [
    ...new Set(
      terms
        .map((term) => (typeof term === "string" ? term.trim().toLowerCase() : "")) // make sure each term is a string type and lowercase
        .filter(Boolean)
    )
  ].slice(0,20);  // Limit it to only 20 terms with slice

  if (uniqueUserTerms.length === 0) {
    return {error: "There neeeds to be at least one term to translate."}; /// make sure that theres at least one term in the set otherwise theres no point in translating it to anything
  }

  const matches = await Promise.all(
    uniqueUserTerms.map(async (term) => {
      // This unnests ingredients/ner across every recipe with an ILIKE scan, so
      // cap it per-term — a slow match must not hang the whole agent round.
      const client = await readOnlyPool.connect();
      try {
        await client.query('BEGIN READ ONLY');
        await client.query("SET LOCAL statement_timeout = '5000ms'");
        const {rows} = await client.query(QUERY, [`%${term}%`]);        /// this is the bit that converts user terms into database terms
        await client.query('COMMIT');
        return {term, matches:rows};                                    // return the user term and the d atabase ones it matches
      } catch (error:any) {
        await client.query('ROLLBACK').catch(()=>{});
        return {term, matches:[], error: error.message || 'lookup failed'};
      } finally {
        client.release();
      }
    })
  );

  return {matches};                                                   // return all the matches
}
