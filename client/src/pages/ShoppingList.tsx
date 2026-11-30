import { useState } from "react";
import { useShoppingList } from "../state/ShoppingListContext";
import { PlusIcon } from "../components/Icons";
import styles from "./ShoppingList.module.css";

export default function ShoppingList() {
  const { items, addItem, toggleItem, removeItem, clearDone } = useShoppingList();
  const [text, setText] = useState("");

  const left = items.filter((s) => !s.done).length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addItem(text);
    setText("");
  };

  return (
    <div className={styles.page}>
      <header className="screen-header">
        <h1>Shopping List</h1>
        <small>Add items yourself, or add what a recipe is missing</small>
      </header>

      <div className={styles.body}>
        <div className={styles.actions}>
          <span>
            {left} of {items.length} left to buy
          </span>
          <button className={styles.linkBtn} onClick={clearDone}>
            Clear checked
          </button>
        </div>

        <div className={styles.items}>
          {items.length > 0 ? (
            items.map((s) => (
              <div key={s.id} className={`${styles.item} ${s.done ? styles.done : ""}`}>
                <input
                  type="checkbox"
                  checked={s.done}
                  onChange={() => toggleItem(s.id)}
                  aria-label={`Got ${s.name}`}
                />
                <span className={styles.name}>
                  {s.name}
                  {s.from && <span className={styles.from}>for {s.from}</span>}
                </span>
                <button
                  className={styles.remove}
                  onClick={() => removeItem(s.id)}
                  aria-label={`Remove ${s.name}`}
                >
                  ✕
                </button>
              </div>
            ))
          ) : (
            <div className={styles.empty}>Your list is empty. Add an item below.</div>
          )}
        </div>
      </div>

      <form className={styles.form} onSubmit={submit}>
        <input
          type="text"
          placeholder="Add an item, e.g. 2 lb salmon"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <button type="submit" aria-label="Add item">
          <PlusIcon />
        </button>
      </form>
    </div>
  );
}
