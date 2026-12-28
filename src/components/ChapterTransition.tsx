import Avatar from "./Avatar";
import styles from "./ChapterTransition.module.css";

interface ChapterTransitionProps {
  eyebrow: string;
  title: string;
  /** Verhaftete Person, deren Porträt gezeigt wird. */
  suspect: string;
  text: string;
  rating?: { stars: string; label: string; detail: string };
  buttonLabel: string;
  onContinue: () => void;
}

function ChapterTransition({
  eyebrow,
  title,
  suspect,
  text,
  rating,
  buttonLabel,
  onContinue,
}: ChapterTransitionProps) {
  return (
    <div className={styles.overlay}>
      <div className={styles.card}>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.suspect}>
          <Avatar name={suspect} size={96} />
          {suspect}
        </div>
        <p className={styles.text}>{text}</p>
        {rating && (
          <div className={styles.rating}>
            <span className={styles.stars} role="img" aria-label={rating.label}>
              {rating.stars}
            </span>
            <span className={styles.ratingDetail}>{rating.detail}</span>
          </div>
        )}
        <button className={styles.continueButton} onClick={onContinue}>
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}

export default ChapterTransition;
