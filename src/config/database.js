const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('./index');
const logger = require('../utils/logger');

let db;

function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return db;
}

function initDb() {
  // make sure the data directory exists
  const dbDir = path.dirname(path.resolve(config.db.path));
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  db = new Database(path.resolve(config.db.path));

  // WAL mode is way better for concurrent reads — default journal is trash for this use case
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  logger.info(`SQLite database connected: ${config.db.path}`);
  return db;
}

function closeDb() {
  if (db) {
    db.close();
    db = null;
    logger.info('Database connection closed');
  }
}

module.exports = { getDb, initDb, closeDb };
