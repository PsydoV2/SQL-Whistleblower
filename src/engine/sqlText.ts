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
    [/no such table: (.+)/, (n) => `Die Tabelle „${n}“ gibt es nicht. Alle Namen stehen im Fenster „Tabellen“.`],
    [/no such column: (.+)/, (n) => `Die Spalte „${n}“ gibt es nicht. Texte gehören in einfache Anführungszeichen, z. B. 'Text'.`],
    [/ambiguous column name: (.+)/, (n) => `„${n}“ kommt in mehreren Tabellen vor. Schreib den Tabellennamen davor, z. B. employees.${n}.`],
    [/near "(.+)": syntax error/, (n) => `Kurz vor oder bei „${n}“ stimmt etwas nicht. Fehlt ein Komma oder ist ein Schlüsselwort vertippt?`],
    [/(incomplete input)/, () => "Die Abfrage ist unvollständig. Fehlt am Ende etwas oder ist eine Klammer offen?"],
    [/misuse of aggregate: (.+)/, () => "COUNT, SUM & Co. dürfen nicht in WHERE stehen. Nutze dafür HAVING nach GROUP BY."],
  ];
  for (const [pattern, explain] of rules) {
    const match = error.match(pattern);
    if (match) return explain(match[1]);
  }
  return null;
}
