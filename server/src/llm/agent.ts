// Gemini agent loop: send the user prompt + tool declarations to the model, run
// the tools it requests, feed the results back, and repeat until it returns a
// final answer.
//
// RPM optimization: every model turn (including each tool round-trip) is one
// Gemini API request, and the free tier allows only ~15 requests/minute. The
// database schema never changes between requests, so instead of letting the
// model spend a whole round-trip calling get_database_schema on every message,
// we fetch it ONCE, cache it, and embed it directly in the system prompt. That
// removes a guaranteed request per message. find_canonical_entities is also made
// conditional so simple queries skip it, shaving another request.

import {FunctionDeclaration, GoogleGenAI, Type, type Content} from "@google/genai";
import {findCanonicalEntities} from "../tools/findCanonicalEntities.js";
import {executeReadOnlySql} from "../tools/executeReadOnlySql.js";
import {getDatabaseSchema} from "../tools/getDatabaseSchema.js";
import {addShoppingListItems} from "../tools/addShoppingListItems.js";

const MAX_ITERATIONS = 12;

const BASE_PROMPT = `You are a culinary database assistant for PostgreSQL. The full
database schema is given below, so you do NOT need to look it up — never ask for it.

The current signed-in user is user_id = 1. Whenever the user says "my" / "I have"
(my pantry, my inventory, my shopping list, my meal plan), it refers to this user,
so ALWAYS filter those tables with WHERE user_id = 1 (e.g. the pantry is
SELECT ingredients FROM user_inventory WHERE user_id = 1).

Rules:
- Use ONLY read-only SELECT or WITH queries through execute_read_only_sql. Never modify data.
- Call find_canonical_entities ONLY when the user's wording might not match stored values
  (slang, synonyms, brand names, plurals). Skip it for already-standard terms to save steps.
- Prefer a single efficient query that answers the request; don't run extra queries.
- Explain empty results plainly and suggest an alternative.
- If an SQL query returns rowCount 0 or an empty rows array, stop searching and tell the user that no matching recipes were found.
- Do not call tools again after an empty SQL result; explain that the search was too specific and suggest changing a filter.
- Do not add recipe ingredients automatically unless the user asks you to add them.
- Never modify the database through execute_read_only_sql.

When you present a recipe, format the reply in Markdown exactly like this:

## <Recipe Title>
**Calories per serving:** ~<n> kcal · **Protein:** ~<n> g   (include whatever stats you have)

**Ingredients**
- <ingredient>
- <ingredient>

**Instructions**
1. <step>
2. <step>

For non-recipe answers (lists, comparisons), still use Markdown: bold key terms and
use bullet or numbered lists so the reply is easy to read.`;

// Build a compact human-readable schema string the model can read cheaply.
function formatSchema(schema: any): string {
  const cols: any[] = schema?.columns ?? [];
  const fks: any[] = schema?.foreignKeys ?? [];

  const byTable = new Map<string, string[]>();
  for (const c of cols) {
    // Render array columns as e.g. text[] (data_type is "ARRAY", udt_name "_text").
    const type = c.data_type === 'ARRAY'
      ? `${String(c.udt_name).replace(/^_/, '')}[]`
      : c.data_type;
    if (!byTable.has(c.table_name)) byTable.set(c.table_name, []);
    byTable.get(c.table_name)!.push(`${c.column_name} ${type}`);
  }

  const tables = [...byTable.entries()]
    .map(([t, c]) => `  ${t}(${c.join(', ')})`)
    .join('\n');

  const relations = fks.length
    ? fks.map((f) =>
        `  ${f.source_table}.${f.source_column} -> ${f.target_table}.${f.target_column}`,
      ).join('\n')
    : '  (none)';

  return `TABLES:\n${tables}\n\nFOREIGN KEYS:\n${relations}`;
}

// Cache the schema text across requests so we hit the DB (and never the model)
// for it only once per server lifetime.
let schemaTextCache: string | null = null;
async function getSchemaText(): Promise<string> {
  if (schemaTextCache === null) {
    const schema = await getDatabaseSchema();
    schemaTextCache = formatSchema(schema);
  }
  return schemaTextCache;
}

const recipeTools: FunctionDeclaration[] = [
  {
    name: 'find_canonical_entities',
    description: 'Translate user terminology to database terms/values. Use only when needed.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        terms: {
          type: Type.ARRAY,
          items: {type:Type.STRING},
          description: "The terms from the user to translate into database terms.",
        },
      },
      required: ['terms'],
    },
  },
  {
    name: 'execute_read_only_sql',
    description: 'Run a read-only PostgreSQL SELECT or WITH statement.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        sql: {
          type: Type.STRING,
          description: "The SQL statement to run. Can only be SELECT or WITH",
        },
      },
      required: ['sql'],
    },
  },
  {
    name: 'add_shopping_list_items',
    description: 'Add ingredients or grocery items to the user shopping list only when the user explicitly asks.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: 'The grocery item name.',
              },
              added_for: {
                type: Type.STRING,
                description: 'Optional recipe or meal name associated with the item.',
              },
            },
            required: ['name'],
          },
          description: 'Shopping-list items to add.',
        },
      },
      required: ['items'],
    },
  },
];

const getTools: Record<string, (args: any) => Promise<unknown>> = {
  find_canonical_entities: ({terms}: {terms:string[]}) => {
    return findCanonicalEntities(terms);
  },
  execute_read_only_sql: ({sql}: {sql:string}) => {
    return executeReadOnlySql(sql);
  },
  add_shopping_list_items: ({items}: {items: Array<{name: string; added_for?: string}>}) => {
    return addShoppingListItems(items);
  }
};

export async function runGemini(userPrompt: string, history: Array<{ role: 'user' | 'bot'; text: string }> = [],): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("The Gemini API key is missing! :(");

  const aiSDK = new GoogleGenAI({apiKey: key});
  const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const systemInstruction = `${BASE_PROMPT}\n\n${await getSchemaText()}`;
  const contents: Content[] = history.map((entry) => ({
    role: entry.role === 'bot' ? 'model' : 'user',
    parts: [{text: entry.text}],
  }));
  contents.push({ role: 'user', parts: [{ text: userPrompt }] });
  let iters = 0;

  while (iters < MAX_ITERATIONS) {
    iters++;

    const resp = await aiSDK.models.generateContent({
        model, contents, config: {
          systemInstruction,
          tools: [{functionDeclarations: recipeTools}]
        }
    });

    const calls = resp.functionCalls ?? [];
    if (calls.length === 0) {
      const text = resp.text?.trim();
      if (text) return text;
      throw new Error("Gemini returned an empty response :(");
    }

    const modelReply = resp.candidates?.[0]?.content;
    if (modelReply) contents.push(modelReply);

    const tools: Content['parts'] = await Promise.all(
      calls.map(async (call) => {
        const handler = call.name ? getTools[call.name] : undefined;
<<<<<<< Updated upstream

        let output: unknown;
        if (handler) {
          try {
            output = await handler(call.args ?? {});
          } catch (error) {
            output = {
              error: error instanceof Error ? error.message : 'The tool request failed.',
            };
          }
        } else {
          output = { error: `This is an unknown tool - ${call.name}` };
        }

=======
        console.log(`[chat] iter ${iters}/${MAX_ITERATIONS} tool=${call.name} args=${JSON.stringify(call.args)}`);
        const output = handler ? await handler(call.args ?? {}) : {error: `This is an unknown tool - ${call.name}`};
>>>>>>> Stashed changes
        return {
          functionResponse: {
            id: call.id, name: call.name, response: {output}
          }
        };
      }),
    );

    const emptySqlResult = tools.some((part) => {
      const response = part.functionResponse?.response?.output;
      return typeof response === 'object' &&
        response !== null &&
        'rowCount' in response &&
        (response as {rowCount: number}).rowCount === 0;
    });

    if (emptySqlResult) {
      return 'I could not find any recipes matching those search criteria. Try changing your query.';
    }

    contents.push({role: 'user', parts: tools});
  }

<<<<<<< Updated upstream
  throw new Error(`Gemini hit the max iteration limit of ${MAX_ITERATIONS}`);
=======
  // Out of tool-rounds: instead of throwing a raw error at the user, make one
  // final call with NO tools so the model is forced to answer in text using
  // whatever it has already gathered.
  console.warn(`[chat] hit max iterations (${MAX_ITERATIONS}); forcing a final answer without tools`);
  const final = await aiSDK.models.generateContent({
    model,
    contents: [
      ...contents,
      {role:'user', parts:[{text:
        'You have run out of tool calls. Answer now in Markdown using only the ' +
        'data already gathered above. If nothing matched, say so plainly and ' +
        'suggest how to rephrase the request.'}]},
    ],
    config: { systemInstruction },
  });
  if (final.text) return final.text.trim();
  return "I couldn't find a matching recipe for that. Try rephrasing — for example, name a single main ingredient or a calorie limit.";
>>>>>>> Stashed changes
}
