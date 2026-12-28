import { memo, useState } from "react";
import type { TableData } from "../types/story.types";
import { inferColumnType } from "../engine/columnTypes";
import styles from "./TableViewer.module.css";

interface TableViewerProps {
  tables: Record<string, TableData>;
  onInsert: (token: string) => void;
}

// Die konkreten Werte werden bewusst NICHT angezeigt – nur das Schema –,
// damit der Fall nicht durch bloßes Ablesen der Tabelle gelöst werden kann.
function TableViewer({ tables, onInsert }: TableViewerProps) {
  const tableNames = Object.keys(tables);
  const [selected, setSelected] = useState(tableNames[0] ?? null);

  const activeTable = selected ? tables[selected] : null;

  return (
    <div className={styles.viewer}>
      <div className={styles.tableList}>
        <div className={styles.listLabel}>Tables</div>
        {tableNames.map((name) => (
          <div key={name} className={styles.tableRow}>
            <button
              className={`${styles.tableButton} ${
                name === selected ? styles.tableButtonActive : ""
              }`}
              onClick={() => setSelected(name)}
            >
              {name}
            </button>
            <button
              className={styles.insertButton}
              onClick={() => onInsert(name)}
              title={`Insert "${name}" into the SQL console`}
              aria-label={`Insert ${name} into the SQL console`}
            >
              +
            </button>
          </div>
        ))}
      </div>
      <div className={styles.tableWrapper}>
        {activeTable && selected && (
          <div className={styles.schema}>
            <div className={styles.schemaHeader}>
              <span className={styles.schemaName}>{selected}</span>
              <span className={styles.schemaMeta}>
                {activeTable.columns.length} columns · {activeTable.rows.length}{" "}
                rows
              </span>
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Column</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {activeTable.columns.map((col, index) => (
                  <tr key={col}>
                    <td className={styles.colCell}>
                      <button
                        className={styles.columnButton}
                        onClick={() => onInsert(col)}
                        title={`Insert "${col}" into the SQL console`}
                      >
                        {col}
                      </button>
                    </td>
                    <td className={styles.typeCell}>
                      {inferColumnType(activeTable.rows, index)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={styles.schemaHint}>
              Only the schema is shown here. Use the SQL console to query the
              data, e.g.{" "}
              <code className={styles.schemaCode}>SELECT * FROM {selected};</code>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(TableViewer);
