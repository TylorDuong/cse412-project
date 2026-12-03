// Gemini agent loop steps - Send the user prompt and tool declarations to the AI model, 
// run the tools the AI requests,
// then finally send the results back until Gemini returns a final response to send back to the user.

import { FunctionDeclaration, GoogleGenAI, Type, type Content} from '@google/genai';
import { findCanonicalEntities } from '../tools/findCanonicalEntities.js';
import { executeReadOnlySql } from '../tools/executeReadOnlySql.js';
import { getDatabaseSchema } from '../tools/getDatabaseSchema.js';
 
const MAX_ITERATIONS = 8;
const PROMPT = `You are a culinary database assistant for PostgreSQL. 
  First call the get_database_schema function before writing queries. 
  Then call the find_canonical_entities function to simplify and substitute terms from the user
  with actual terms from the database to query it. Use only read-only SELECT 
  or WITH SQL through the execute_read_only_sql function. Be sure to never modify the database and
  explain any empty results clearly and answer with concise, useful cooking information.`;

const recipeTools: FunctionDeclaration[] = [
  {
    name: 'get_database_schema',
    description: 'Get the tables, columns, and relationships from the PostgreSQL database.',
  },
  
  {
    name: 'find_canonical_entities',
    description: 'Translate user terminology to database terms/values.',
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
];

const getTools: Record<string, (args: any) => Promise<unknown>> = { 
  get_database_schema: () => getDatabaseSchema(),
  find_canonical_entities: ({terms}: {terms:string[]}) => {
    return findCanonicalEntities(terms);
  },
  execute_read_only_sql: ({sql}: {sql:string}) => {
    return executeReadOnlySql(sql);
  }
};

export async function runGemini(userPrompt: string): Promise<string> {
  const key =  process.env.GEMINI_API_KEY;
  if (!key) throw new Error("The Gemini API key is missing! :(");

  const aiSDK = new GoogleGenAI({apiKey: key});
  const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const contents: Content[] = [{role:'user', parts: [{text: userPrompt}]}];
  let iters = 0;

  while (iters < MAX_ITERATIONS) {
    iters++;

    const resp = await aiSDK.models.generateContent({
        model, contents, config: {
          systemInstruction: PROMPT,
          tools: [{functionDeclarations: recipeTools}]
        }
    });

    const calls = resp.functionCalls;
    if (!calls?.length) {
      if (resp.text) {
        return resp.text.trim();
      }
      throw new Error("Gemini returned an empty response :(");
    }

    const modelReply = resp.candidates?.[0]?.content;
    if (modelReply) contents.push(modelReply);

    const tools = await Promise.all(
      calls.map(async (call) => {
        const handler = call.name ? getTools[call.name] : undefined;
        const output = handler ? await handler(call.args ?? {}) : {error: `This is an unknown tool - ${call.name}`};
        return {
          functionResponse: {
            id: call.id, name: call.name, response: {output}
          }
        };
      })
    );

    contents.push({role:'user', parts:tools});

  }
  throw new Error(`Gemini hit the max iteration limit of ${MAX_ITERATIONS}`);
}











