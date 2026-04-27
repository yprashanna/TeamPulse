const fs = require('fs');
const path = require('path');
const { initDb, getDb } = require('../config/database');
const logger = require('../utils/logger');

function setupDatabase() {
  // init the connection (creates the file if it doesn't exist)
  initDb();
  const db = getDb();

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');

  // sqlite's exec runs multiple statements — perfect for schema setup
  db.exec(schema);

  logger.info('Database schema applied successfully');
  return db;
}

// allow running this directly: node src/db/setup.js
if (require.main === module) {
  try {
    setupDatabase();
    logger.info('Database setup complete');
    process.exit(0);
  } catch (err) {
    logger.error('Database setup failed:', err);
    process.exit(1);
  }
}

module.exports = { setupDatabase };
