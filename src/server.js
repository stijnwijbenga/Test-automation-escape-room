const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// Ensure data dir exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// SQLite setup
const dbPath = path.join(dataDir, 'escape.db');
const db = new sqlite3.Database(dbPath);

// Health
app.get('/api/ping', (req, res) => {
  res.json({ ok: true, message: 'pong' });
});

// Room 1 validation is client-side. Provide hint endpoint.
app.get('/api/room1/hint', (req, res) => {
  res.json({ hint: 'Use your UI test tool to reveal hidden elements.' });
});

// Room 2: API gate using token from Room 1 and header X-API-Key
app.get('/api/secret', (req, res) => {
  const token = String(req.query.token || '');
  const apiKey = String(req.get('X-API-Key') || '');

  const expectedToken = process.env.ROOM1_TOKEN || 'RED-2815';
  const expectedApiKey = process.env.API_KEY || 'octocat-42';

  if (token !== expectedToken) {
    return res.status(401).json({ ok: false, error: 'Invalid token from Room 1.' });
  }
  if (apiKey !== expectedApiKey) {
    return res.status(403).json({ ok: false, error: 'Missing or wrong X-API-Key header.' });
  }

  return res.json({ ok: true, code2: 'BLUE-9073', next: '/room3.html' });
});

// Room 3: hint endpoint that nudges users to the DB
app.get('/api/room3/hint', (req, res) => {
  res.json({
    hint:
      'Use the local SQLite DB. Try: npm run db:cli then SELECT value FROM secrets WHERE name = "door_code_3";',
  });
});

// Provide a tiny read endpoint to show DB schema (non-spoiler)
app.get('/api/db/info', (req, res) => {
  db.all("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;", (err, rows) => {
    if (err) return res.status(500).json({ ok: false, error: err.message });
    res.json({ ok: true, tables: rows.map((r) => r.name) });
  });
});

// Fallback to index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Escape Room server running at http://localhost:${PORT}`);
});


