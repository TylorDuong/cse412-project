import PlaceholderScreen from "../components/PlaceholderScreen";
import { PlannerIcon } from "../components/Icons";
import { recipes } from "../data/sampleData";
import styles from "../components/PlaceholderScreen.module.css";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function Planner() {
  return (
    <PlaceholderScreen
      title="Meal Planner"
      subtitle="Plan your week, build your list"
      icon={<PlannerIcon size={30} />}
      message="A weekly calendar for scheduling meals. Soon you'll drag recipes onto days and generate a shopping list for your grocery run."
      preview={
        <>
          <p className={styles.previewTitle}>This week</p>
          {days.map((day, idx) => {
            const recipe = recipes[idx % recipes.length];
            return (
              <div key={day} className={styles.row}>
                <div className={styles.rowIcon}>{recipe.emoji}</div>
                <div className={styles.rowInfo}>
                  <h3>{day}</h3>
                  <p>{recipe.name}</p>
                </div>
                <span className={styles.rowBadge}>{recipe.cal} cal</span>
              </div>
            );
          })}
        </>
      }
    />
  );
}
