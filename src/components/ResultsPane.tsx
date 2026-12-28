import { memo } from "react";
import type { QueryResult } from "../engine/sqlEngine";
import { explainSqlError } from "../engine/sqlText";
import styles from "./ResultsPane.module.css";

interface ResultsPaneProps {
  results: QueryResult[] | null;
  error: string | null;
}

function ResultsPane({ results, error }: ResultsPaneProps) {
  if (error) {
    const explanation = explainSqlError(error);
    return (
      <div className={styles.pane}>
        <div className={styles.error} role="alert">
          {explanation && <p className={styles.explanation}>{explanation}</p>}
          {error}
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className={styles.pane}>
        <p className={styles.placeholder}>
          Your query results will appear here. Open the “Tables” window to see
          which tables exist.
        </p>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className={styles.pane}>
        <p className={styles.emptyResult}>
          Query succeeded and returned no result set.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.pane}>
      {results.map((result, index) => (
        <div key={index} className={styles.resultBlock}>
          <table className={styles.table}>
            <thead>
              <tr>
                {result.columns.map((col, colIndex) => (
                  // JOINs liefern oft gleichnamige Spalten, daher der Index.
                  <th key={colIndex}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((value, colIndex) => (
                    <td key={colIndex}>{value === null ? "NULL" : String(value)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className={styles.rowCount}>
            {result.countCapped && "over "}
            {result.totalRows.toLocaleString("en-GB")} {result.totalRows === 1 ? "row" : "rows"}
            {result.totalRows > result.rows.length &&
              `, showing the first ${result.rows.length}`}
          </div>
        </div>
      ))}
    </div>
  );
}

// Beim Ziehen eines Fensters soll die Tabelle nicht neu gerendert werden.
export default memo(ResultsPane);
