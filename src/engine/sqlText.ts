const TOKEN =
  /(--.*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|\b(select|from|where|join|left|inner|outer|cross|on|using|group|order|by|having|limit|offset|as|and|or|not|in|is|null|like|between|exists|distinct|union|all|case|when|then|else|end|with|recursive|asc|desc|count|sum|avg|min|max|insert|into|values|update|set|delete|create|drop|table|view)\b/gi;

export type TokenKind = "comment" | "string" | "number" | "keyword" | null;

/** Zerlegt SQL für die Einfärbung im Editor. */
export function tokenizeSql(sql: string): { text: string; kind: TokenKind }[] {
  const tokens: { text: string; kind: TokenKind }[] = [];
  let last = 0;
  for (const match of sql.matchAll(TOKEN)) {
    if (match.index > last) {
      tokens.push({ text: sql.slice(last, match.index), kind: null });
    }
    const kind = match[1] ? "comment" : match[2] ? "string" : match[3] ? "number" : "keyword";
    tokens.push({ text: match[0], kind });
    last = match.index + match[0].length;
  }
  tokens.push({ text: sql.slice(last), kind: null });
  return tokens;
}

/** Übersetzt häufige SQLite-Fehler in einen konkreten nächsten Schritt. */
export function explainSqlError(error: string): string | null {
  const rules: [RegExp, (name: string) => string][] = [
    [/no such table: (.+)/, (n) => `There is no table “${n}”. The “Tables” window lists all names.`],
    [/no such column: (.+)/, (n) => `There is no column “${n}”. Text values need single quotes, e.g. 'text'.`],
    [/ambiguous column name: (.+)/, (n) => `“${n}” exists in more than one table. Put the table name in front, e.g. employees.${n}.`],
    [/near "(.+)": syntax error/, (n) => `Something is wrong at or just before “${n}”. Is a comma missing or a keyword misspelled?`],
    [/(incomplete input)/, () => "The query is incomplete. Is something missing at the end or a bracket still open?"],
    [/misuse of aggregate: (.+)/, () => "COUNT, SUM and similar functions are not allowed in WHERE. Use HAVING after GROUP BY instead."],
  ];
  for (const [pattern, explain] of rules) {
    const match = error.match(pattern);
    if (match) return explain(match[1]);
  }
  return null;
}
