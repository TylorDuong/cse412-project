import { Link, useParams } from "react-router-dom";
import { recipes } from "../data/sampleData";
import { useShoppingList } from "../state/ShoppingListContext";
import styles from "./RecipeDetail.module.css";

export default function RecipeDetail() {
  const { id } = useParams();
  const { addItem } = useShoppingList();
  const recipe = recipes.find((r) => r.id === Number(id));

  if (!recipe) {
    return (
      <div className={styles.missing}>
        <p>That recipe doesn’t exist.</p>
        <Link to="/">Back to dashboard</Link>
      </div>
    );
  }

  return (
    <>
      <header className={styles.hero}>
        <Link to="/" className={styles.back} aria-label="Back">
          ‹
        </Link>
        <div className={styles.heroEmoji}>{recipe.emoji}</div>
        <h1>{recipe.name}</h1>
        <p>{recipe.description}</p>
        <div className={styles.heroMeta}>
          <span>⏱ {recipe.time} min</span>
          <span>🔥 {recipe.cal} cal</span>
          <span>🍽 {recipe.servings} servings</span>
        </div>
      </header>

      <div className={styles.body}>
        <div className={styles.macros}>
          {[
            { label: "Protein", value: `${recipe.protein} g` },
            { label: "Carbs", value: `${recipe.carbs} g` },
            { label: "Fat", value: `${recipe.fat} g` },
          ].map((m) => (
            <div key={m.label} className={styles.macro}>
              <span className={styles.macroLabel}>{m.label}</span>
              <span className={styles.macroValue}>{m.value}</span>
            </div>
          ))}
        </div>

        <section>
          <h2 className={styles.sectionTitle}>Ingredients</h2>
          <div className={styles.ingList}>
            {recipe.ingredients.map((i) => (
              <div key={i} className={styles.ingRow}>
                <span>{i}</span>
              </div>
            ))}
          </div>
          <button
            className={styles.addAllBtn}
            onClick={() => recipe.ingredients.forEach((i) => addItem(i, recipe.name))}
          >
            + Add all to shopping list
          </button>
        </section>

        <section>
          <h2 className={styles.sectionTitle}>Instructions</h2>
          <div className={styles.comingSoon}>
            <span className={styles.badge}>Coming soon</span>
            <p>Step-by-step instructions will appear here once recipes are loaded from the database.</p>
          </div>
        </section>
      </div>
    </>
  );
}
