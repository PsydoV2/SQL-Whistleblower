import { useMemo } from "react";
import { loadStoryRegistry } from "../engine/storyLoader";
import { getStoryProgress } from "../engine/progressStore";
import { formatStars, MAX_STARS } from "../engine/verdict";
import styles from "./MainMenu.module.css";

interface MainMenuProps {
  onSelectStory: (storyId: string, storyPath: string, storyTitle: string) => void;
}

function MainMenu({ onSelectStory }: MainMenuProps) {
  const registry = useMemo(() => loadStoryRegistry(), []);

  return (
    <div className={styles.menu}>
      <header className={styles.header}>
        <h1>SQL-Whistleblower</h1>
        <p className={styles.subtitle}>Fälle lösen. Mit echtem SQL. Lies die Akte, befrag die Datenbank, verhafte die richtige Person.</p>
      </header>
      <div className={styles.grid}>
        {registry.stories.map((entry, index) => {
          const progress = getStoryProgress(entry.id);
          return (
            <button
              key={entry.id}
              className={styles.card}
              onClick={() => onSelectStory(entry.id, entry.path, entry.title)}
            >
              <span className={styles.tab}>Akte {String(index + 1).padStart(2, "0")}</span>
              <div className={styles.cardHeader}>
                <h2>{entry.title}</h2>
                {progress?.completed && progress.runFinished ? (
                  <span className={styles.badge}>
                    Gelöst
                    {progress.bestStars && (
                      <span
                        role="img"
                        aria-label={`Bestwertung ${progress.bestStars} von ${MAX_STARS} Sternen`}
                      >
                        {" "}
                        {formatStars(progress.bestStars)}
                      </span>
                    )}
                  </span>
                ) : progress ? (
                  <span className={styles.badge}>
                    Kapitel {progress.currentChapter}
                  </span>
                ) : null}
              </div>
              <div className={styles.cardBody}>
                <p className={styles.description}>{entry.description}</p>
                <div className={styles.meta}>
                  <span>{entry.difficulty}</span>
                  <span>~{entry.estimatedMinutes} Min.</span>
                  <span className={styles.action}>
                    {!progress
                      ? "Fall öffnen"
                      : progress.runFinished
                        ? "Neu aufrollen"
                        : "Weiter ermitteln"}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default MainMenu;
