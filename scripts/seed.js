const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'escape.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(
    'CREATE TABLE IF NOT EXISTS secrets (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, value TEXT)'
  );

  const upsert = db.prepare(
    'INSERT INTO secrets(name, value) VALUES(?, ?) ON CONFLICT(name) DO UPDATE SET value=excluded.value'
  );
  upsert.run('door_code_1', 'RED-2815');
  upsert.run('door_code_2', 'BLUE-9073');
  upsert.run('door_code_3', 'GREEN-5541');
  upsert.run('final_phrase_part', 'GIT-HISTORY');
  upsert.finalize();
});

db.close(() => {
  // eslint-disable-next-line no-console
  console.log('Database seeded at', dbPath);
});


