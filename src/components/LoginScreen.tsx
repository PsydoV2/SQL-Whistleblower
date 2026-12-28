import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Icon from "./Icon";
import styles from "./LoginScreen.module.css";

interface LoginScreenProps {
  storyTitle: string;
  onLogin: () => void;
  onCancel: () => void;
}

function LoginScreen({ storyTitle, onLogin, onCancel }: LoginScreenProps) {
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const loginTimerRef = useRef<number | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => () => window.clearTimeout(loginTimerRef.current), []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (loggingIn) return;
    setLoggingIn(true);
    loginTimerRef.current = window.setTimeout(onLogin, 650);
  }

  return (
    <div className={styles.screen}>
      <button className={styles.cancel} onClick={onCancel}>
        ← Abbrechen
      </button>

      <div className={styles.caseBanner}>
        <span className={styles.caseLabel}>Falldatei</span>
        <span className={styles.caseTitle}>{storyTitle}</span>
      </div>

      <div className={styles.tile}>
        <div className={styles.avatar} aria-hidden="true">
          <Icon name="agent" />
        </div>
        <div className={styles.userName}>Ermittler</div>

        {loggingIn ? (
          <div className={styles.welcome}>
            <div className={styles.spinner} aria-hidden="true" />
            <span>Willkommen…</span>
          </div>
        ) : (
          <form className={styles.loginForm} onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              className={styles.password}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Passwort"
              aria-label="Passwort"
            />
            <button
              className={styles.loginButton}
              type="submit"
              aria-label="Anmelden"
            >
              →
            </button>
          </form>
        )}
      </div>

      {!loggingIn && (
        <p className={styles.hint}>Enter drücken zum Anmelden, das Passwort ist beliebig</p>
      )}

      <div className={styles.footer}>Corp-Security · Ermittlungs-Terminal</div>
    </div>
  );
}

export default LoginScreen;
