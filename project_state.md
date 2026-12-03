# Project State — CulinaAI (CSE 412 Group 23)

_Last updated: 2026-12-02_

## What the app is
AI-driven culinary assistant (see `Docs/Proposal-Phase1.md`): recipe search, nutrition
macros, meal planning, pantry inventory, shopping lists, via a natural-language chatbot.

## Stack / layout
- **Frontend:** React 19 + TS (Vite) in `client/` — dev on :5173, `/api` proxied to :3001.
- **Backend:** Node + Express + TS in `server/` — listens on :3001.
- **LLM:** Google Gemini (`@google/genai`) agent loop in `server/src/llm/agent.ts`
  with tools `get_database_schema`, `find_canonical_entities`, `execute_read_only_sql`.
- **DB:** PostgreSQL 18 on **localhost:5432** (not the README's 8888 example).
  DB `culinary`: 1,023,484 recipes, 7,231 basket_products, demo user/inventory.

## Environment
- Single source-of-truth `.env` at repo root (root `.env`, not per-workspace).
  `server/src/env.ts` loads it explicitly so it works with cwd=`server/`.
- `DATABASE_URL` = postgres:postgres@localhost:5432/culinary (read/write).
- `DATABASE_READONLY_URL` = culinary_ro:culinary_ro@localhost:5432/culinary (read-only).

## Verified working (2026-12-02)
- [x] Postgres up; `culinary` DB fully loaded (recipes + basket).
- [x] `culinary_ro` read-only role created (can SELECT, cannot write).
- [x] `GET /api/health` → `{status:"ok"}`.
- [x] `GET /api/recipes?search=` → 50 rows with nutrition (server + via client proxy).
- [x] Client builds clean (`npm run build -w client`) and dev-serves on :5173.
- [x] `POST /api/chat` — full end-to-end: agent loop (schema→canonical→read-only SQL)
      returns a real recipe from the dataset with correct macros. WORKING.

## Fixes applied this session
- `server/src/tools/getDatabaseSchema.ts`: `table_query`→`table_schema`,
  `key_constraints_usage`→`key_column_usage` (both broke the schema tool / chat),
  and return `.rows` instead of full pg Result objects.
- `server/src/env.ts` (new) + `server/src/index.ts`: load root `.env` reliably
  (previously unset at runtime → SASL password errors on all DB calls).
- Created `culinary_ro` DB role with read-only grants.
- `client/src/pages/Chat.tsx`: removed dead `demoReply` + unused imports (was
  breaking the client build under `noUnusedLocals`).

## Editable screens (DB-backed, added 2026-12-02)
All list screens now read AND write to Postgres (live INSERT/UPDATE/DELETE for the demo):
- **Pantry** → `user_inventory.ingredients` array. `GET/POST/DELETE /api/pantry`
  (add/remove = `UPDATE` with array_append/array_remove).
- **Shopping List** → new `shopping_list_items` table. `GET/POST/PATCH/DELETE
  /api/shopping-list` + `POST /api/shopping-list/clear-checked`. Context
  (`ShoppingListContext`) is now API-backed, so Chat/RecipeDetail/Dashboard
  "Add to list" buttons persist too.
- **Planner** → new `meal_plans` table. `GET/POST/DELETE /api/planner`.
- Schema additions in `db/schema.sql`; sample rows in `db/seed.sql` (idempotent).
- Demo user is hard-coded `user_id = 1`.
- Dashboard remains the populated browse view on `sampleData.ts` (emoji/tag mock);
  not wired to writes by design.

## Chat reliability fixes (2026-12-02, session 2)
- **"max iterations reached" crash fixed**: `agent.ts` no longer throws when it
  runs out of tool-rounds. It now makes one final model call with tools disabled
  to force a text answer from whatever it gathered. Cap raised 8 → 12
  (`MAX_ITERATIONS`). Added `[chat]` per-tool-call logging to the server console.
- `findCanonicalEntities.ts`: wrapped its full-table unnest+ILIKE lookup in a
  `BEGIN READ ONLY` txn with `statement_timeout = 5000ms` (previously no timeout —
  a slow term could hang an agent round). Failing term now returns empty, not throw.
- `routes/chat.ts`: Gemini 429 / quota / RESOURCE_EXHAUSTED now returns a friendly
  "hit its request limit, wait a minute" message + HTTP 429 instead of raw JSON.
- Verified: ground beef query runs clean repeatedly; only failure now is genuine
  free-tier quota exhaustion (429), which is a billing/rate limit, not a code bug.
- **"pantry is empty" chat bug fixed**: DB was fine (user_id=1 has 10 ingredients);
  the agent didn't know its user id and sometimes filtered `user_inventory` by a
  wrong user_id. Added a line to `BASE_PROMPT` in `agent.ts` stating the current
  user is user_id = 1 and that "my pantry/inventory/shopping list/meal plan" must
  filter `WHERE user_id = 1`. Now reads the real pantry deterministically.

## Outstanding / blockers
- **Gemini API key / model**: real key set in `.env`; `GEMINI_MODEL` updated
  `gemini-2.5-flash` → `gemini-3.5-flash-lite` (old model was retired for new users).
  `.env.example` updated to match. Chat verified working end-to-end.
- Dashboard / Pantry / Planner / ShoppingList screens still use `client/src/data/sampleData.ts`
  (static) — only Chat and Nutrition are wired to live backend endpoints.

## Run it
```bash
npm run dev   # server :3001 + client :5173 concurrently
```
