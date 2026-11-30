import PlaceholderScreen from "../components/PlaceholderScreen";
import { PantryIcon } from "../components/Icons";
import { ingredients } from "../data/sampleData";
import styles from "../components/PlaceholderScreen.module.css";

export default function Pantry() {
  return (
    <PlaceholderScreen
      title="Pantry"
      subtitle="Track what you have on hand"
      icon={<PantryIcon size={30} />}
      message="Your inventory lives here. Soon you'll add, edit, and track quantities so the assistant can suggest meals from what you already own."
      preview={
        <>
          <p className={styles.previewTitle}>In your pantry</p>
          {ingredients
            .filter((i) => i.have)
            .slice(0, 5)
            .map((i) => (
              <div key={i.name} className={styles.row}>
                <div className={styles.rowIcon}>{i.emoji}</div>
                <div className={styles.rowInfo}>
                  <h3>{i.name}</h3>
                  <p>{i.qty}</p>
                </div>
                <span className={styles.rowBadge}>In pantry</span>
              </div>
            ))}
        </>
      }
    />
  );
}
