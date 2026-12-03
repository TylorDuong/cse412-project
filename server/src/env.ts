// Loads environment variables from the repo-root .env before any other module
// (notably db/pool.ts) reads process.env. The server's cwd is server/ under the
// npm workspace, so the default dotenv lookup would miss the root .env — resolve
// it relative to this file instead. Import this module FIRST in index.ts so it
// runs before route/pool imports that read these vars at load time.
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
