import type { BriefingMail } from "../types/story.types";
import Avatar from "./Avatar";
import styles from "./MailClient.module.css";

interface MailClientProps {
  mail: BriefingMail;
}

function MailClient({ mail }: MailClientProps) {
  return (
    <div className={styles.mail}>
      <div className={styles.headerRow}>
        <Avatar name={mail.from} size={48} />
        <div className={styles.headerText}>
          <div>
            <span>From:</span>
            {mail.from}
          </div>
          <div className={styles.subject}>{mail.subject}</div>
        </div>
      </div>
      <div className={styles.body}>{mail.body}</div>
    </div>
  );
}

export default MailClient;
