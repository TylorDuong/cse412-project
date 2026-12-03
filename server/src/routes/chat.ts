import {Router} from "express";
import {runGemini} from "../llm/agent.js";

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

  // Actually send the message to gemini and return the message it sends back
  try {
    const response = await runGemini(message);
    resp.json({response});
  } catch (error) {
    console.error('Chat request failed:', error);

    const message = error instanceof Error ? error.message : 'The chat request failed.';
    resp.status(500).json({error: message});
  }
});

export default router;
