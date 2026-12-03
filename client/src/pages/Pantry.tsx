import { useEffect, useState } from "react";
import { PlusIcon } from "../components/Icons";
import styles from "./Pantry.module.css";

export default function Pantry() {
  const [items, setItems] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/pantry")
      .then((r) => (r.ok ? r.json() : { ingredients: [] }))
      .then((d: { ingredients: string[] }) => setItems(d.ingredients ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = text.trim();
    if (!item) return;
    setText("");
    try {
      const resp = await fetch("/api/pantry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item }),
      });
      const data = await resp.json();
      if (resp.ok) setItems(data.ingredients);
    } catch {
      /* ignore */
    }
  };

  const remove = async (item: string) => {
    setItems((prev) => prev.filter((i) => i !== item)); // optimistic
    try {
      const resp = await fetch(`/api/pantry/${encodeURIComponent(item)}`, { method: "DELETE" });
      const data = await resp.json();
      if (resp.ok) setItems(data.ingredients);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={styles.page}>
      <header className="screen-header">
        <h1>Pantry</h1>
        <small>What you have on hand — used to suggest meals</small>
      </header>

      <div className={styles.body}>
        <div className={styles.count}>
          {loading ? "Loading…" : `${items.length} ingredient${items.length === 1 ? "" : "s"} in your pantry`}
        </div>

        <div className={styles.items}>
          {!loading && items.length === 0 && (
            <div className={styles.empty}>Your pantry is empty. Add something below.</div>
          )}
          {items.map((item) => (
            <div key={item} className={styles.item}>
              <span className={styles.dot} />
              <span className={styles.name}>{item}</span>
              <button
                className={styles.remove}
                onClick={() => remove(item)}
                aria-label={`Remove ${item}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>

      <form className={styles.form} onSubmit={add}>
        <input
          type="text"
          placeholder="Add an ingredient, e.g. spinach"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <button type="submit" aria-label="Add ingredient">
          <PlusIcon />
        </button>
      </form>
    </div>
  );
}
