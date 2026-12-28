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
        <p className={styles.subtitle}>Solve cases with real SQL. Read the file, question the database, arrest the right person.</p>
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
              <span className={styles.tab}>Case {String(index + 1).padStart(2, "0")}</span>
              <div className={styles.cardHeader}>
                <h2>{entry.title}</h2>
                {progress?.completed && progress.runFinished ? (
                  <span className={styles.badge}>
                    Solved
                    {progress.bestStars && (
                      <span
                        role="img"
                        aria-label={`Best rating: ${progress.bestStars} of ${MAX_STARS} stars`}
                      >
                        {" "}
                        {formatStars(progress.bestStars)}
                      </span>
                    )}
                  </span>
                ) : progress ? (
                  <span className={styles.badge}>
                    Chapter {progress.currentChapter}
                  </span>
                ) : null}
              </div>
              <div className={styles.cardBody}>
                <p className={styles.description}>{entry.description}</p>
                <div className={styles.meta}>
                  <span>{entry.difficulty}</span>
                  <span>~{entry.estimatedMinutes} min</span>
                  <span className={styles.action}>
                    {!progress
                      ? "Open case"
                      : progress.runFinished
                        ? "Reopen case"
                        : "Continue"}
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
