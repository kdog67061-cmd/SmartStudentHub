"use strict";

const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const databasePath = path.resolve(
  __dirname,
  process.env.DATABASE_PATH || "./data/smartstudenthub.sqlite"
);
fs.mkdirSync(path.dirname(databasePath), { recursive: true });

const database = new Database(databasePath);
database.pragma("journal_mode = WAL");

module.exports = database;
