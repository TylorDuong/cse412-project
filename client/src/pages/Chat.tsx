import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ChatMessage, Recipe } from "../types";
import { recipes } from "../data/sampleData";
import { useShoppingList } from "../state/ShoppingListContext";
import { MicIcon, RecipeBookIcon, SendIcon } from "../components/Icons";
import styles from "./Chat.module.css";

const suggestions = [
  "What can I make with my pantry?",
  "Find me a salmon recipe",
  "High-protein dinner under 500 cal",
  "Make it gluten-free",
];

const initialMessages: ChatMessage[] = [
  {
    id: 1,
    role: "bot",
    text: "Hi! Tell me what you’re craving, any dietary needs, or what’s in your pantry, and I’ll find something to cook.",
  },
];

let nextId = 2;

// Demo reply generator. Stands in for the server until /api/chat is implemented.
// Matches on individual query words against each recipe's name, ingredients, and tags.
function demoReply(text: string): ChatMessage {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const hay = (r: Recipe) => [r.name, ...r.ingredients, ...r.tags].join(" ").toLowerCase();
  const matches: Recipe[] = recipes
    .filter((r) => {
      const h = hay(r);
      return words.some((w) => w.length >= 4 && h.includes(w));
    })
    .slice(0, 2);

  if (matches.length > 0) {
    return {
      id: nextId++,
      role: "bot",
      text: `I found ${matches.length} ${matches.length === 1 ? "recipe" : "recipes"} that fit. Tap a card to view the full recipe.`,
      searched: text,
      recipes: matches,
    };
  }
  return {
    id: nextId++,
    role: "bot",
    text: "(Demo) Once the server is connected, Gemini will answer this using the recipe database.",
  };
}

export default function Chat() {
  const navigate = useNavigate();
  const { addItem } = useShoppingList();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { id: nextId++, role: "user", text: trimmed }]);
    setInput("");

    // Send the user's msg to Gemini and send back the response
    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({message: trimmed}),
      });

      const data = await resp.json();

      if (!resp.ok) {
        // If the response returns an error, show that error to the user
        setMessages((prev) => [...prev, {id: nextId++, role: "bot", text: data.error || "Something went wrong with the response!"}]);
        return;
      }
      // Send gemini's response
      setMessages((prev) => [...prev, {id: nextId++, role: "bot", text: data.response}]);
    } catch (error) {
      // If there was an error sending the message, tell the user
      setMessages((prev) => [...prev, {id: nextId++, role: "bot", text: "Couldn't reach the server!! :("}]);
    }
  };

  return (
    <div className={styles.chat}>
      <header className={styles.head}>
        <div className={styles.headIcon}>
          <RecipeBookIcon size={22} />
        </div>
        <div className={styles.headInfo}>
          <h1>Kitchen Assistant</h1>
          <div className={styles.status}>
            <span className={styles.dot} />
            Recipes, pantry &amp; macros
          </div>
        </div>
      </header>

      <div className={styles.messages} ref={messagesRef}>
        <div className={styles.timestamp}>Today, 5:42 PM</div>
        {messages.map((m) => (
          <div key={m.id} className={styles.group}>
            {m.searched && (
              <div className={styles.searched}>
                <span>Searched: {m.searched}</span>
              </div>
            )}
            <div className={`${styles.msg} ${m.role === "user" ? styles.user : styles.bot}`}>{m.text}</div>
            {m.recipes?.map((r) => (
              <article key={r.id} className={styles.resultCard}>
                <div className={styles.resultTop}>
                  <div className={styles.resultThumb}>{r.emoji}</div>
                  <div className={styles.resultInfo}>
                    <h2>{r.name}</h2>
                    <div className={styles.resultMeta}>
                      <span>{r.time} min</span>
                      <span>·</span>
                      <span>{r.servings} servings</span>
                    </div>
                  </div>
                  <div className={styles.kcal}>{r.cal} kcal</div>
                </div>
                <div className={styles.macroGrid}>
                  <div className={styles.macroCell}>
                    <span>Protein</span>
                    <strong>{r.protein} g</strong>
                  </div>
                  <div className={styles.macroCell}>
                    <span>Carbs</span>
                    <strong>{r.carbs} g</strong>
                  </div>
                  <div className={styles.macroCell}>
                    <span>Fat</span>
                    <strong>{r.fat} g</strong>
                  </div>
                </div>
                <div className={styles.resultActions}>
                  <button className={styles.primaryBtn} onClick={() => navigate(`/recipe/${r.id}`)}>
                    View recipe
                  </button>
                  <button
                    className={styles.secondaryBtn}
                    onClick={() => r.ingredients.forEach((i) => addItem(i, r.name))}
                  >
                    Add to list
                  </button>
                </div>
              </article>
            ))}
          </div>
        ))}
      </div>

      <div className={styles.inputArea}>
        <div className={styles.suggest}>
          {suggestions.map((s) => (
            <button key={s} onClick={() => sendMessage(s)}>
              {s}
            </button>
          ))}
        </div>
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
        >
          <div className={styles.inputWrap}>
            <input
              type="text"
              placeholder="Ask for a recipe, swap, or grocery list…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Message Kitchen Assistant"
            />
            <button type="button" className={styles.micBtn} aria-label="Voice input">
              <MicIcon />
            </button>
          </div>
          <button type="submit" className={styles.sendBtn} aria-label="Send message">
            <SendIcon />
          </button>
        </form>
      </div>
    </div>
  );
}
