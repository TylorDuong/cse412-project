// Must be first: loads the repo-root .env before pool.ts reads process.env.
import './env.js';
import express from 'express';
import cors from 'cors';
import chatRouter from './routes/chat.js';
import recipesRouter from './routes/recipes.js';
import pantryRouter from './routes/pantry.js';
import shoppingListRouter from './routes/shoppingList.js';
import plannerRouter from './routes/planner.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/chat', chatRouter);
app.use('/api/recipes', recipesRouter);
app.use('/api/pantry', pantryRouter);
app.use('/api/shopping-list', shoppingListRouter);
app.use('/api/planner', plannerRouter);

const port = Number(process.env.PORT ?? 3001);

app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
