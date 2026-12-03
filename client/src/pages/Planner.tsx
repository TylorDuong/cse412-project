import { useEffect, useState } from "react";
import { PlusIcon } from "../components/Icons";
import styles from "./Planner.module.css";

type Meal = { id: number; day: string; recipe_title: string; calories: number | null };

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function Planner() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [day, setDay] = useState(DAYS[0]);
  const [title, setTitle] = useState("");

  useEffect(() => {
    fetch("/api/planner")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Meal[]) => setMeals(rows))
      .catch(() => setMeals([]))
      .finally(() => setLoading(false));
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const recipe_title = title.trim();
    if (!recipe_title) return;
    setTitle("");
    try {
      const resp = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, recipe_title }),
      });
      const row = await resp.json();
      if (resp.ok) setMeals((prev) => [...prev, row]);
    } catch {
      /* ignore */
    }
  };

  const remove = async (id: number) => {
    setMeals((prev) => prev.filter((m) => m.id !== id)); // optimistic
    try {
      await fetch(`/api/planner/${id}`, { method: "DELETE" });
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={styles.page}>
      <header className="screen-header">
        <h1>Meal Planner</h1>
        <small>Plan your week — add or remove meals</small>
      </header>

      <div className={styles.body}>
        {loading && <div className={styles.empty}>Loading…</div>}
        {!loading &&
          DAYS.map((d) => {
            const dayMeals = meals.filter((m) => m.day === d);
            if (dayMeals.length === 0) return null;
            return (
              <div key={d} className={styles.dayGroup}>
                <div className={styles.dayLabel}>{d}</div>
                {dayMeals.map((m) => (
                  <div key={m.id} className={styles.meal}>
                    <div className={styles.mealInfo}>
                      <h3>{m.recipe_title}</h3>
                      {m.calories != null && <p>{m.calories} cal</p>}
                    </div>
                    <button
                      className={styles.remove}
                      onClick={() => remove(m.id)}
                      aria-label={`Remove ${m.recipe_title}`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
        {!loading && meals.length === 0 && (
          <div className={styles.empty}>No meals planned yet. Add one below.</div>
        )}
      </div>

      <form className={styles.form} onSubmit={add}>
        <select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Day">
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d.slice(0, 3)}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Add a recipe to this day"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoComplete="off"
        />
        <button type="submit" aria-label="Add meal">
          <PlusIcon />
        </button>
      </form>
    </div>
  );
}
