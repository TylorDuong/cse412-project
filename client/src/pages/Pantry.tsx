import {useState} from "react";
import {PlusIcon} from "../components/Icons";
import {usePantry} from "../state/PantryContext";
import styles from "./Pantry.module.css";

export default function Pantry() {
  const {items, loading, addItem, removeItem} = usePantry();
  const [text, setText] = useState("");

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    await addItem(text);
    setText("");
  };

  const remove = async (item: string) => {
    await removeItem(item);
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
