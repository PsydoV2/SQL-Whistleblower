import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Avatar from "./Avatar";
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
        ← Cancel
      </button>

      <div className={styles.caseBanner}>
        <span className={styles.caseLabel}>Case file</span>
        <span className={styles.caseTitle}>{storyTitle}</span>
      </div>

      <div className={styles.tile}>
        <Avatar name="Detective" size={120} />
        <div className={styles.userName}>Detective</div>

        {loggingIn ? (
          <div className={styles.welcome}>
            <div className={styles.spinner} aria-hidden="true" />
            <span>Welcome…</span>
          </div>
        ) : (
          <form className={styles.loginForm} onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              className={styles.password}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              aria-label="Password"
            />
            <button
              className={styles.loginButton}
              type="submit"
              aria-label="Log in"
            >
              →
            </button>
          </form>
        )}
      </div>

      {!loggingIn && (
        <p className={styles.hint}>Press Enter to log in, any password works</p>
      )}

      <div className={styles.footer}>Corp-Security · Investigation Terminal</div>
    </div>
  );
}

export default LoginScreen;
