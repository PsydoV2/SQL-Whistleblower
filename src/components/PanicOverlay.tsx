import { useEffect } from "react";
import styles from "./PanicOverlay.module.css";

interface PanicOverlayProps {
  onDismiss: () => void;
}

// Neutrale "Tarn"-Ansicht (Boss-Key): überdeckt den Spiel-Tab unauffällig,
// nachdem im Vordergrund bereits ein echter neuer Tab geöffnet wurde.
// Tab-Titel und Favicon werden auf eine harmlose Standard-Ansicht getauscht.
const DECOY_TITLE = "New Tab";

// Schlichtes, neutrales Favicon (grauer Kreis) als Data-URI.
const DECOY_FAVICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">' +
      '<circle cx="8" cy="8" r="7" fill="#c7ccd1"/></svg>',
  );

// Es gibt mehrere Icon-Links (ICO und SVG). Alle müssen getauscht werden, sonst
// zeigt der Browser im Tab weiter das Spiel-Logo.
function getFaviconLinks() {
  return [...document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')];
}

function PanicOverlay({ onDismiss }: PanicOverlayProps) {
  useEffect(() => {
    const previousTitle = document.title;
    const previousIcons = getFaviconLinks().map((link) => ({
      link,
      href: link.href,
    }));
    document.title = DECOY_TITLE;
    for (const { link } of previousIcons) link.href = DECOY_FAVICON;
    return () => {
      document.title = previousTitle;
      for (const { link, href } of previousIcons) link.href = href;
    };
  }, []);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onDismiss();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onDismiss]);

  return (
    <div
      className={styles.overlay}
      onClick={onDismiss}
      role="button"
      tabIndex={0}
      title="Click or press Esc to continue"
    >
      <div className={styles.spinner} aria-hidden="true" />
      <p className={styles.hint}>Click or press Esc to continue</p>
    </div>
  );
}

export default PanicOverlay;
