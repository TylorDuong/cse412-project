import type { ReactNode } from "react";
import styles from "./PlaceholderScreen.module.css";

interface PlaceholderScreenProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  message: string;
  // Optional preview rows so the screen doesn't look empty.
  preview?: ReactNode;
}

// Reusable "coming soon" screen for features that are planned but not yet built.
export default function PlaceholderScreen({ title, subtitle, icon, message, preview }: PlaceholderScreenProps) {
  return (
    <>
      <header className="screen-header">
        <h1>{title}</h1>
        <small>{subtitle}</small>
      </header>
      <div className={styles.body}>
        <div className={styles.hero}>
          <div className={styles.icon}>{icon}</div>
          <p className={styles.badge}>Coming soon</p>
          <p className={styles.message}>{message}</p>
        </div>
        {preview}
      </div>
    </>
  );
}
