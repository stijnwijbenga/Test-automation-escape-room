const path = require('path');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Generate random solutions on server start
function generateRandomSolutions() {
  const colors = ['RED', 'BLUE', 'GREEN', 'PURPLE', 'ORANGE', 'YELLOW'];
  const numbers = Array.from({length: 9999}, (_, i) => String(i).padStart(4, '0'));
  const twoDigits = () => String(Math.floor(Math.random() * 100)).padStart(2, '0');
  
  const room1Base = `${colors[Math.floor(Math.random() * colors.length)]}-${numbers[Math.floor(Math.random() * numbers.length)]}`;
  const room1Token = `${room1Base}-${twoDigits()}-${twoDigits()}`; // COLOR-XXXX-YY-ZZ
  const room2Code = `${colors[Math.floor(Math.random() * colors.length)]}${numbers[Math.floor(Math.random() * numbers.length)]}-${twoDigits()}-${twoDigits()}`; // COLORXXXX-YY-ZZ
  const room3Code = `${colors[Math.floor(Math.random() * colors.length)]}${numbers[Math.floor(Math.random() * numbers.length)]}-${twoDigits()}-${twoDigits()}`; // COLORXXXX-YY-ZZ
  const apiKey = `octocat-${Math.floor(Math.random() * 100)}`;
  
  return { room1Token, room2Code, room3Code, apiKey };
}

// Load solutions from database on startup
let solutions = {};
async function loadSolutions() {
  try {
    const result = await pool.query('SELECT name, value FROM secrets WHERE name IN ($1, $2, $3, $4)', 
      ['door_code_1', 'door_code_2', 'door_code_3', 'api_key']);
    
    solutions.room1Token = result.rows.find(r => r.name === 'door_code_1')?.value || 'RED-2815';
    solutions.room2Code = result.rows.find(r => r.name === 'door_code_2')?.value || 'BLUE-9073';
    solutions.room3Code = result.rows.find(r => r.name === 'door_code_3')?.value || 'GREEN1234-55-41';
    solutions.apiKey = result.rows.find(r => r.name === 'api_key')?.value || `octocat-${Math.floor(Math.random() * 100)}`;
    
    console.log('✅ Server started with solutions loaded from database');
  } catch (err) {
    console.error('Error loading solutions, using defaults:', err.message);
    solutions = generateRandomSolutions();
  }
}

// Simple session store for room progression
const sessions = new Map();
function getSessionId(req) {
  return req.cookies.sessionId || req.get('X-Session-ID') || req.query.sessionId || 'default';
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Session middleware
app.use((req, res, next) => {
  if (!req.cookies.sessionId) {
    const sessionId = Math.random().toString(36).substring(2, 15);
    res.cookie('sessionId', sessionId, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 }); // 24 hours
    req.cookies.sessionId = sessionId;
  }
  next();
});

// Protected room routes (must be before static files)
app.get('/room1.html', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'room1.html'));
});

app.get('/room2.html', (req, res) => {
  const sessionId = getSessionId(req);
  const session = sessions.get(sessionId) || { completedRooms: [] };
  
  if (!session.completedRooms.includes(1)) {
    return res.status(403).send(`
      <html><body style="font-family: system-ui; text-align: center; padding: 2rem; background: #0f0f12; color: #e9e9ee;">
        <h1>🔒 Access Denied</h1>
        <p>You must complete Room 1 first!</p>
        <a href="/" style="color: #7cc7ff;">← Back to overview</a>
      </body></html>
    `);
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'room2.html'));
});

app.get('/room3.html', (req, res) => {
  const sessionId = getSessionId(req);
  const session = sessions.get(sessionId) || { completedRooms: [] };
  
  if (!session.completedRooms.includes(2)) {
    return res.status(403).send(`
      <html><body style="font-family: system-ui; text-align: center; padding: 2rem; background: #0f0f12; color: #e9e9ee;">
        <h1>🔒 Access Denied</h1>
        <p>You must complete Room 2 first!</p>
        <a href="/" style="color: #7cc7ff;">← Back to overview</a>
      </body></html>
    `);
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'room3.html'));
});

app.get('/final.html', (req, res) => {
  const sessionId = getSessionId(req);
  const session = sessions.get(sessionId) || { completedRooms: [] };
  
  if (!session.completedRooms.includes(3)) {
    return res.status(403).send(`
      <html><body style="font-family: system-ui; text-align: center; padding: 2rem; background: #0f0f12; color: #e9e9ee;">
        <h1>🔒 Access Denied</h1>
        <p>You must complete Room 3 first!</p>
        <a href="/" style="color: #7cc7ff;">← Back to overview</a>
      </body></html>
    `);
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'final.html'));
});

// Static files (for other assets)
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// Postgres setup (Docker defaults)
const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 55432),
  user: process.env.PGUSER || 'app',
  password: process.env.PGPASSWORD || 'app',
  database: process.env.PGDATABASE || 'escape',
});

// Health
app.get('/api/ping', (req, res) => {
  res.json({ ok: true, message: 'pong' });
});

// Room access validation
app.get('/api/room/:roomId/access', (req, res) => {
  const sessionId = getSessionId(req);
  const roomId = req.params.roomId;
  const session = sessions.get(sessionId) || { completedRooms: [] };
  
  const roomNumber = parseInt(roomId.replace('room', ''));
  const hasAccess = roomNumber === 1 || session.completedRooms.includes(roomNumber - 1);
  
  res.json({ 
    ok: hasAccess, 
    completedRooms: session.completedRooms,
    currentRoom: roomNumber 
  });
});

// Mark room as completed
app.post('/api/room/:roomId/complete', (req, res) => {
  const sessionId = getSessionId(req);
  const roomId = req.params.roomId;
  const roomNumber = parseInt(roomId.replace('room', ''));
  
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { completedRooms: [] });
  }
  
  const session = sessions.get(sessionId);
  if (!session.completedRooms.includes(roomNumber)) {
    session.completedRooms.push(roomNumber);
  }
  
  res.json({ 
    ok: true, 
    completedRooms: session.completedRooms,
    nextRoom: roomNumber < 3 ? `room${roomNumber + 1}` : 'final'
  });
});

// Room 1 validation is client-side. Provide hint endpoint.
app.get('/api/room1/hint', (req, res) => {
  res.json({ hint: 'Use your UI test tool to reveal hidden elements.' });
});

// Room 1: provide a fragment for multi-step assembly
app.get('/api/room1/fragment', (req, res) => {
  const index = String(req.query.i || '');
  if (index === '3') {
    // Get the API fragment part from the token
    const parts = solutions.room1Token.split('-');
    const apiFragment = parts[3] || '';
    return res.json({ fragment: apiFragment });
  }
  return res.status(404).json({ error: 'No fragment for that index' });
});

// Room 1: get current token info
app.get('/api/room1/token', (req, res) => {
  const fullToken = solutions.room1Token;
  // Split token into 3 parts: COLOR-XXXX-YY-ZZ
  const parts = fullToken.split('-');
  const baseToken = `${parts[0]}-${parts[1]}`; // COLOR-XXXX
  const cssSuffix = parts[2] || ''; // YY
  const apiFragment = parts[3] || ''; // ZZ
  
  res.json({ 
    baseToken, 
    cssSuffix, 
    apiFragment, 
    fullToken 
  });
});

// Room 1: validate token
app.post('/api/room1/validate', (req, res) => {
  const { token } = req.body || {};
  const isValid = token === solutions.room1Token;
  res.json({ ok: isValid });
});

// Room 2: get current code info
app.get('/api/room2/info', (req, res) => {
  const fullCode = solutions.room2Code;
  // Split code into 3 parts: COLORXXXX-YY-ZZ
  const parts = fullCode.split('-');
  const baseCode = parts[0]; // COLORXXXX
  const part2 = parts[1] || ''; // YY
  const part3 = parts[2] || ''; // ZZ
  
  res.json({ 
    baseCode, 
    part2, 
    part3, 
    fullCode,
    apiKey: solutions.apiKey 
  });
});

// Room 2: validate code
app.post('/api/room2/validate', (req, res) => {
  const { code } = req.body || {};
  const isValid = code === solutions.room2Code;
  res.json({ ok: isValid });
});

// Room 3: validate code
app.post('/api/room3/validate', (req, res) => {
  const { code } = req.body || {};
  const isValid = code === solutions.room3Code;
  res.json({ ok: isValid });
});

// Room 2: Puzzle 1 - Get base code from API challenge
app.get('/api/room2/puzzle1', (req, res) => {
  const baseCode = solutions.room2Code.split('-')[0]; // COLORXXXX
  res.set('X-Secret-Code', baseCode);
  res.json({ 
    challenge: "Find the secret code in the response headers",
    hint: "Look for the X-Secret-Code header in the response."
  });
});

// Room 2: Puzzle 2 - Get second part from API maze
app.get('/api/room2/puzzle2', (req, res) => {
  const part2 = solutions.room2Code.split('-')[1]; // YY
  const maze = [
    { 
      id: 1, 
      question: "Which HTTP method is idempotent and is used to completely replace an existing resource in REST?", 
      answer: "put", 
      next: "Use the answer as the 'step' parameter for the next call, for example: /api/room2/puzzle2?step=<answer>"
    },
    { 
      id: 2, 
      question: "In Git, what is the term for rewriting commit history by applying changes onto another base branch?", 
      answer: "rebase", 
      next: "Use the answer as the 'step' parameter for the next call"
    },
    { 
      id: 3, 
      question: "In API testing, what is the unique identifier added to requests to ensure the correct response can be matched?", 
      answer: "correlation", 
      next: "Use the answer as the 'step' parameter for the next call"
    },
    { 
      id: 4, 
      question: "In Cypress, which command is used to spy on or stub network requests?", 
      answer: "intercept", 
      next: "Use the answer as the 'step' parameter for the next call"
    },
    { 
      id: 5, 
      question: "In performance testing, what is the maximum number of simultaneous users a system can handle before failing called?", 
      answer: "capacity", 
      next: "Use the answer as the 'step' parameter for the next call",
      secret: part2
    }
  ];
  
  const step = req.query.step;
  let current;
  
  if (!step) {
    // Starting point
    current = maze[0];
  } else {
    // Find the step that matches the answer from the previous question
    const previousStep = maze.find(m => m.answer === step);
    if (previousStep) {
      // If the previous step was step 5, we're at the end - return the secret
      if (previousStep.id === 5) {
        current = { secret: part2 };
      } else {
        // Get the next step in sequence
        const nextId = previousStep.id + 1;
        current = maze.find(m => m.id === nextId);
      }
    }
  }
  
  if (current) {
    // If this is the final step, just return the secret
    if (current.secret) {
      res.json({ secret: current.secret });
    } else {
      const response = {
        id: current.id,
        question: current.question,
        next: current.next,
        hint: "The answer to this question is the 'step' parameter for the next API call."
      };
      res.json(response);
    }
  } else {
    res.status(404).json({ 
      error: "Invalid maze step", 
      hint: "Start with /api/room2/puzzle2 (no parameters) and use each answer as the 'step' parameter for the next call."
    });
  }
});

// Room 2: Puzzle 3 - Get third part from API encryption
app.get('/api/room2/puzzle3', (req, res) => {
  const encrypted = btoa("The third part is: " + solutions.room2Code.split('-')[2]);
  res.json({
    encrypted,
    hint: "Decode this base64 string to get the third part."
  });
});

// Room 2: multi-step handshake (nonce -> authorize -> secret)
const nonces = new Map();
function generateNonce() {
  return Math.random().toString(36).slice(2, 10);
}
app.get('/api/room2/nonce', (req, res) => {
  const id = Math.random().toString(36).slice(2, 8);
  const nonce = generateNonce();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  nonces.set(id, { nonce, expiresAt, authorized: false, challenge: null });
  res.json({ id, nonce, ttlSeconds: 300 });
});

app.post('/api/room2/authorize', (req, res) => {
  const apiKey = String(req.get('X-API-Key') || '');
  if (apiKey !== solutions.apiKey) {
    return res.status(403).json({ ok: false, error: 'Missing or wrong X-API-Key header.' });
  }
  const { token, id, nonce } = req.body || {};
  const record = nonces.get(String(id));
  if (!record || record.expiresAt < Date.now()) {
    return res.status(400).json({ ok: false, error: 'Invalid or expired nonce id.' });
  }
  if (nonce !== record.nonce) {
    return res.status(400).json({ ok: false, error: 'Nonce does not match.' });
  }
  if (token !== solutions.room1Token) {
    return res.status(401).json({ ok: false, error: 'Invalid token from Room 1.' });
  }
  const challenge = `CHAL-${record.nonce.toUpperCase()}`;
  record.authorized = true;
  record.challenge = challenge;
  res.json({ ok: true, challenge });
});

app.get('/api/secret', (req, res) => {
  const token = String(req.query.token || '');
  const apiKey = String(req.get('X-API-Key') || '');
  const challenge = String(req.get('X-Auth-Challenge') || '');

  if (token !== solutions.room1Token) {
    return res.status(401).json({ ok: false, error: 'Invalid token from Room 1.' });
  }
  if (apiKey !== solutions.apiKey) {
    return res.status(403).json({ ok: false, error: 'Missing or wrong X-API-Key header.' });
  }
  // Find an authorized nonce with matching challenge
  let valid = false;
  for (const [, rec] of nonces) {
    if (rec.authorized && rec.challenge === challenge && rec.expiresAt >= Date.now()) {
      valid = true;
      break;
    }
  }
  if (!valid) {
    return res.status(428).json({ ok: false, error: 'Missing or invalid X-Auth-Challenge.' });
  }
  // Mark Room 2 as completed
  const sessionId = getSessionId(req);
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { completedRooms: [] });
  }
  const session = sessions.get(sessionId);
  if (!session.completedRooms.includes(2)) {
    session.completedRooms.push(2);
  }
  
  return res.json({ ok: true, code2: solutions.room2Code, next: '/room3.html' });
});

// Room 3: Database Maze Navigation
app.get('/api/room3/maze', async (req, res) => {
  try {
    const { node } = req.query;
    
    if (!node) {
      // Starting point
      const result = await pool.query('SELECT * FROM maze_nodes WHERE node_id = $1', ['start']);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Maze not found' });
      }
      
      const currentNode = result.rows[0];
      const response = {
        node_id: currentNode.node_id,
        description: currentNode.description,
        available_paths: []
      };
      
      if (currentNode.left_path) response.available_paths.push({ direction: 'left', path: currentNode.left_path });
      if (currentNode.right_path) response.available_paths.push({ direction: 'right', path: currentNode.right_path });
      if (currentNode.forward_path) response.available_paths.push({ direction: 'forward', path: currentNode.forward_path });
      if (currentNode.back_path) response.available_paths.push({ direction: 'back', path: currentNode.back_path });
      
      response.instructions = "Navigate the maze by calling this endpoint with ?node=<node_id>. Use the available_paths to move around.";
      
      return res.json(response);
    }
    
    // Get specific node
    const result = await pool.query('SELECT * FROM maze_nodes WHERE node_id = $1', [node]);
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        error: 'Invalid node', 
        hint: 'Start with ?node=start or use a valid node_id from available_paths. Example: /api/room3/maze?node=corridor_b (do not include angle brackets < >).'
      });
    }
    
    const currentNode = result.rows[0];
    const response = {
      node_id: currentNode.node_id,
      description: currentNode.description,
      available_paths: []
    };
    
    if (currentNode.left_path) response.available_paths.push({ direction: 'left', path: currentNode.left_path });
    if (currentNode.right_path) response.available_paths.push({ direction: 'right', path: currentNode.right_path });
    if (currentNode.forward_path) response.available_paths.push({ direction: 'forward', path: currentNode.forward_path });
    if (currentNode.back_path) response.available_paths.push({ direction: 'back', path: currentNode.back_path });
    
    if (currentNode.is_dead_end) {
      response.message = "This is a dead end! You must go back.";
      response.available_paths = response.available_paths.filter(p => p.direction === 'back');
    }
    
    if (currentNode.is_exit) {
      response.message = "Congratulations! You've found the exit and completed the maze!";
      response.base_part = currentNode.secret_part; // COLORXXXX
      response.final_instruction = "This is the base part. Next, retrieve part2 (YY) from the SQLite DB.";
    }
    
    if (currentNode.secret_part) {
      response.found_item = currentNode.secret_part;
      response.item_message = `You found a ${currentNode.secret_part}! This might be useful later.`;
    }
    
    res.json(response);
    
  } catch (error) {
    console.error('Maze navigation error:', error);
    res.status(500).json({ error: 'Database error occurred' });
  }
});

// Room 3: hint endpoint that nudges users to the DB
app.get('/api/room3/hint', (req, res) => {
  res.json({
    hint:
      "Step 1: GET /api/room3/maze and navigate to the exit to get the base part (COLORXXXX). Step 2: Use SQLite to retrieve part2 (YY). For example: sqlite3 data/room3.sqlite 'SELECT value FROM r3_parts WHERE name=\'part2\';'. Step 3: Combine with part3 (ZZ) discovered elsewhere to form COLORXXXX-YY-ZZ.",
  });
});

// Provide a tiny read endpoint to show DB schema (non-spoiler)
app.get('/api/db/info', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
    );
    res.json({ ok: true, tables: result.rows.map((r) => r.table_name) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Final validation: expects all parts to unlock
app.post('/api/final/validate', async (req, res) => {
  const { token1, code2, code3 } = req.body || {};
  const ok1 = token1 === solutions.room1Token;
  const ok2 = code2 === solutions.room2Code;
  const ok3 = code3 === solutions.room3Code;
  const success = ok1 && ok2 && ok3;
  
  // Mark Room 3 as completed if all parts are correct
  if (success) {
    const sessionId = getSessionId(req);
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, { completedRooms: [] });
    }
    const session = sessions.get(sessionId);
    if (!session.completedRooms.includes(3)) {
      session.completedRooms.push(3);
    }
  }
  
  res.json({ ok: success, details: { ok1, ok2, ok3 } });
});


// Fallback to index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Start server after loading solutions
loadSolutions().then(() => {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Escape Room server running at http://localhost:${PORT}`);
  });
});


