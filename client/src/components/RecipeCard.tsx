import { useNavigate } from "react-router-dom";
import type { Recipe } from "../types";
import { ingredients } from "../data/sampleData";
import { useShoppingList } from "../state/ShoppingListContext";
import { usePantry } from "../state/PantryContext";
import styles from "./RecipeCard.module.css";

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  const navigate = useNavigate();
  const { addItem, isOnList } = useShoppingList();
  const { items: pantryItems } = usePantry();

  const pantrySet = new Set(
    pantryItems.map((item) => item.toLowerCase().trim()).filter(Boolean),
  );

  const trackedIngredients = new Set(
    ingredients.map((ingredient) => ingredient.name.toLowerCase().trim()),
  );

  const missing = recipe.ingredients.filter((ingredient) => {
    const normalized = ingredient.toLowerCase().trim();
    return trackedIngredients.has(normalized) && !pantrySet.has(normalized);
  });

  const makeable = recipe.ingredients.every((ingredient) => {
    const normalized = ingredient.toLowerCase().trim();
    return !trackedIngredients.has(normalized) || pantrySet.has(normalized);
  });

  const allMissingOnList = missing.length > 0 && missing.every(isOnList);

  const addMissing = (e: React.MouseEvent) => {
    e.stopPropagation(); // don't trigger the card navigation
    missing.forEach((name) => addItem(name, recipe.name));
  };

  return (
    <div
      className={styles.card}
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/recipe/${recipe.id}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") navigate(`/recipe/${recipe.id}`);
      }}
    >
      <div className={styles.thumb}>{recipe.emoji}</div>
      <div className={styles.body}>
        <h3>{recipe.name}</h3>
        <div className={styles.meta}>
          <span>⏱ {recipe.time} min</span>
          <span>🔥 {recipe.cal} cal</span>
        </div>
        <div className={styles.macros}>
          <span className={styles.macro}>P {recipe.protein}g</span>
          <span className={styles.macro}>C {recipe.carbs}g</span>
          <span className={styles.macro}>F {recipe.fat}g</span>
        </div>
        {makeable ? (
          <div className={styles.tagRow}>
            <span className={styles.tag}>✓ Can make now</span>
          </div>
        ) : allMissingOnList ? (
          <button className={`${styles.addBtn} ${styles.added}`} disabled onClick={(e) => e.stopPropagation()}>
            ✓ Missing items on list
          </button>
        ) : (
          <button className={styles.addBtn} onClick={addMissing}>
            + Add missing to list
          </button>
        )}
      </div>
    </div>
  );
}
