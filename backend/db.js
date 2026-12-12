const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const configuredPath = process.env.SQLITE_DB_PATH || "data/assessment.db";
const databasePath =
  configuredPath === ":memory:"
    ? configuredPath
    : path.resolve(__dirname, configuredPath);

if (databasePath !== ":memory:") {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

const database = new DatabaseSync(databasePath);
database.exec("PRAGMA foreign_keys = ON");
database.exec("PRAGMA journal_mode = WAL");
database.exec("PRAGMA busy_timeout = 5000");
database.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
database.exec(fs.readFileSync(path.join(__dirname, "seed.sql"), "utf8"));

function toSqliteQuery(text, values) {
  const orderedValues = [];
  const sql = text.replace(/\$(\d+)/g, (_, index) => {
    orderedValues.push(values[Number(index) - 1]);
    return "?";
  });
  return { sql, values: orderedValues };
}

async function query(text, values = []) {
  const converted = toSqliteQuery(text, values);
  const statement = database.prepare(converted.sql);
  const returnsRows =
    /^\s*(SELECT|WITH|PRAGMA)\b/i.test(converted.sql) ||
    /\bRETURNING\b/i.test(converted.sql);

  if (returnsRows) {
    const rows = statement.all(...converted.values).map((row) => ({ ...row }));
    return { rows, rowCount: rows.length };
  }

  const result = statement.run(...converted.values);
  return {
    rows: [],
    rowCount: Number(result.changes),
    lastInsertRowid: result.lastInsertRowid
  };
}

function close() {
  database.close();
}

module.exports = { close, databasePath, query };
