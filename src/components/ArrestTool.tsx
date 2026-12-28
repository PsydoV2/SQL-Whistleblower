import { useState } from "react";
import type { KeyboardEvent } from "react";
import Avatar from "./Avatar";
import styles from "./ArrestTool.module.css";

interface ArrestToolProps {
  onSubmit: (name: string) => void;
  errorMessage: string | null;
}

function ArrestTool({ onSubmit, errorMessage }: ArrestToolProps) {
  const [name, setName] = useState("");
  const [pendingName, setPendingName] = useState<string | null>(null);

  function handleRequest() {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      return;
    }
    setPendingName(trimmed);
  }

  function handleConfirm() {
    if (pendingName) {
      onSubmit(pendingName);
      setPendingName(null);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      handleRequest();
    }
  }

  if (pendingName) {
    return (
      <div className={styles.tool}>
        <div className={styles.confirmBox}>
          <div className={styles.suspect}>
            <Avatar name={pendingName} size={72} />
            <div>
              <p className={styles.confirmQuestion}>
                Issue an arrest warrant for <strong>{pendingName}</strong>?
              </p>
              <p className={styles.confirmWarning}>
                An arrest has serious consequences. Make sure the evidence is
                conclusive.
              </p>
            </div>
          </div>
          <div className={styles.confirmRow}>
            <button
              className={styles.cancelButton}
              onClick={() => setPendingName(null)}
            >
              Cancel
            </button>
            <button className={styles.submitButton} onClick={handleConfirm}>
              Confirm arrest
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.tool}>
      <p className={styles.label}>
        Who are you arresting? Enter the suspect's full name.
      </p>
      <div className={styles.row}>
        <input
          className={styles.input}
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter name..."
        />
        <button className={styles.submitButton} onClick={handleRequest}>
          Arrest
        </button>
      </div>
      {errorMessage && <p className={styles.error}>{errorMessage}</p>}
    </div>
  );
}

export default ArrestTool;
