import { readOnlyPool } from "../db/pool.js";

export async function executeReadOnlySql(sql: string): Promise<unknown> {
  if (typeof sql !== 'string' || sql.trim().length === 0) {
    return {error: 'SQL is required for this function!'};
  }

  const query = sql.trim(); // get rid of leading and trailing whitespaces if there are any

  if (query.includes(';')) {
    return {error: 'Only one SQL statement is allowed.'};
  }

  // Select the first word and make sure that it is either SLECT or WITH
  const firstWord = query.match(/^([a-z]+)/i)?.[1]?.toUpperCase();
  // Make sure that the furst word is either SELECT or WITH since anything else is not allowed 
  if (firstWord !== 'SELECT' && firstWord !== 'WITH') {
    return {error: 'Only SELECT or WITH statements are allowed!! :('};
  }

  // If any of the following are included in the query it is not allowed since Gemini can only have access to SELECT and WITH
  const unallowedCommands = /\b(INSERT|UPDATE|DELETE|MERGE|DROP|ALTER|CREATE|TRUNCATE|GRANT|REVOKE|COPY|CALL|VACUUM|REINDEX|CLUSTER|REFRESH|DO)\b/i;
  const matchedCommand = query.match(unallowedCommands); // If any of the unallowed commands were used, get which one it was
  if (matchedCommand) {
    return {error: `The SQL statement contains an unallowed command!! Unallowed command used: ${matchedCommand[0].toUpperCase()}`};
  }

  // Run the SQL statement and return the results
  const client = await readOnlyPool.connect();
  try {
    await client.query('BEGIN READ ONLY');
    await client.query("SET LOCAL statement_timeout = '5000ms'");

    // Check if the query already has a LIMIT attached at the end; if not limit it to 200 results
    const limitedQuery = /\bLIMIT\s+\d+/i.test(query) ? query : `${query}\nLIMIT 200`;

    // Send that query to the database and store the results
    const result = await client.query(limitedQuery);
    await client.query('COMMIT');
    
    // return the results
    return {rowCount: result.rowCount, rows: result.rows};
  } catch (error:any) {
    await client.query('ROLLBACK').catch(()=>{});
    return {error: error.message || "The SQL database query failed!!!"};
  } finally {
    client.release();
  }
}
