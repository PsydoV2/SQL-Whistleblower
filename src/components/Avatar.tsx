import { useEffect, useState } from "react";
import styles from "./Avatar.module.css";

interface AvatarProps {
  name: string;
  size: number;
}

/** Schmückendes Porträt. Der Name steht immer als Text daneben. */
function Avatar({ name, size }: AvatarProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("../engine/avatar")
      .then(({ createPortrait }) => {
        if (!cancelled) setSrc(createPortrait(name));
      })
      .catch(() => {
        // Ohne Porträt bleibt die leere Fläche stehen, das Spiel läuft weiter.
      });
    return () => {
      cancelled = true;
    };
  }, [name]);

  return (
    <span className={styles.avatar} style={{ width: size, height: size }}>
      {src && <img src={src} alt="" width={size} height={size} />}
    </span>
  );
}

export default Avatar;
