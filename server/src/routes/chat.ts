import {Router} from "express";
import {runAssistant} from "../llm/agent.js";

const router = Router();

// POST /api/chat - accept a message and return Gemini's answer.
router.post('/', async (req, resp) => {
  // Make sure that the message from the user is a string and that theres no leading or trailing whitespaces
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  // Maske sure that the message actually has stuff in it and isn't just empty
  if (!message) {
    resp.status(400).json({error: 'A message is required to get a response back!'});
    return;
  }

  // Restrict the message to Gemini so that users cant just send massive blocks of text
  if (message.length > 2000) {
    resp.status(400).json({error: 'Messages have to be 2,000 characters or less!'});
    return;
  }

  const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
  const history = rawHistory
    .filter((entry: unknown) => {
      if (!entry || typeof entry !== 'object') return false;
      const item = entry as { role?: unknown; text?: unknown };
      return (item.role === 'user' || item.role === 'bot') && typeof item.text === 'string';
    })
    .slice(-20)
    .map((entry: {role: 'user' | 'bot'; text: string}) => ({
      role: entry.role,
      text: entry.text.slice(0, 2000),
    }));

  // Actually send the message to gemini and return the message it sends back
  try {
    const response = await runAssistant(message, history);
    resp.json({response});
  } catch (error) {
    console.error('Chat request failed:', error);
<<<<<<< Updated upstream
    const message = error instanceof Error ? error.message : 'The chat request failed.';
    resp.status(500).json({error: message});
=======

    const raw = error instanceof Error ? error.message : 'The chat request failed.';

    // Gemini free-tier rate/quota limit — show a friendly message instead of raw JSON.
    if (/\b429\b|quota|rate.?limit|RESOURCE_EXHAUSTED/i.test(raw)) {
      resp.status(429).json({
        error: "The AI assistant has hit its request limit for now (Gemini free-tier quota). Please wait a minute and try again.",
      });
      return;
    }

    resp.status(500).json({error: raw});
>>>>>>> Stashed changes
  }
});

export default router;
