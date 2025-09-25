const path = require('path');
const { Pool } = require('pg');

// Connect to Postgres
const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 55432),
  user: process.env.PGUSER || 'app',
  password: process.env.PGPASSWORD || 'app',
  database: process.env.PGDATABASE || 'escape',
});

async function seedDatabase() {
  try {
    // Create tables
    await pool.query(`
      CREATE TABLE IF NOT EXISTS secrets (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        value TEXT NOT NULL
      )
    `);
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS clues (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        value TEXT NOT NULL
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS maze_nodes (
        id SERIAL PRIMARY KEY,
        node_id VARCHAR(50) UNIQUE NOT NULL,
        description TEXT NOT NULL,
        left_path VARCHAR(50),
        right_path VARCHAR(50),
        forward_path VARCHAR(50),
        back_path VARCHAR(50),
        is_dead_end BOOLEAN DEFAULT FALSE,
        is_exit BOOLEAN DEFAULT FALSE,
        secret_part VARCHAR(10)
      )
    `);

    // Generate truly random solutions
    const colors = ['RED', 'BLUE', 'GREEN', 'PURPLE', 'ORANGE', 'YELLOW', 'CYAN', 'MAGENTA', 'LIME', 'PINK'];
    
    function getRandomColor() {
      return colors[Math.floor(Math.random() * colors.length)];
    }
    
    function getRandomNumber() {
      return String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    }
    
    // Generate Room 1 token with 4 parts: COLOR-XXXX-YY-ZZ
    const color = getRandomColor();
    const number = getRandomNumber();
    const cssSuffix = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    const apiFragment = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    const room1Token = `${color}-${number}-${cssSuffix}-${apiFragment}`;
    
    // Generate Room 2 code with 3 parts: COLORXXXX-YY-ZZ
    const room2Color = getRandomColor();
    const room2Number = getRandomNumber();
    const room2Part2 = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    const room2Part3 = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    const room2Code = `${room2Color}${room2Number}-${room2Part2}-${room2Part3}`;
    
    // Generate Room 3 code with 3 parts: COLORXXXX-YY-ZZ
    const room3Color = getRandomColor();
    const room3Number = getRandomNumber();
    const room3Part2 = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    const room3Part3 = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    const room3Base = `${room3Color}${room3Number}`; // COLORXXXX
    const room3Code = `${room3Base}-${room3Part2}-${room3Part3}`;
    const apiKey = `octocat-${Math.floor(Math.random() * 100)}`;

    // Insert secrets
    await pool.query(`
      INSERT INTO secrets(name, value) VALUES
        ('door_code_1', $1),
        ('door_code_2', $2),
        ('door_code_3', $3),
        ('api_key', $4),
        ('final_phrase_part', 'GIT-HISTORY')
      ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value
    `, [room1Token, room2Code, room3Code, apiKey]);

    // Insert clues
    await pool.query(`
      INSERT INTO clues(name, value) VALUES
        ('room3_start', 'Find table: clues. Then get clue_a'),
        ('clue_a', 'SELECT value FROM clues WHERE name=''clue_b'''),
        ('clue_b', 'Now look in secrets for door_code_3')
      ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value
    `);

    // Insert maze nodes - create a challenging maze with dead ends and backtracking
    await pool.query(`
      INSERT INTO maze_nodes(node_id, description, left_path, right_path, forward_path, back_path, is_dead_end, is_exit, secret_part) VALUES
        ('start', 'You are at the entrance of a dark database maze. Three paths lie before you.', 'corridor_a', 'corridor_b', 'corridor_c', NULL, FALSE, FALSE, NULL),
        ('corridor_a', 'A narrow corridor with flickering lights. You hear echoes from the left.', 'dead_end_1', 'junction_1', NULL, 'start', FALSE, FALSE, NULL),
        ('corridor_b', 'This corridor smells of old data. A door creaks ahead.', NULL, 'corridor_d', 'junction_2', 'start', FALSE, FALSE, NULL),
        ('corridor_c', 'The main corridor. It splits into two directions.', 'junction_1', 'corridor_e', NULL, 'start', FALSE, FALSE, NULL),
        ('corridor_d', 'A dead end with a broken terminal. You must go back.', NULL, NULL, NULL, 'corridor_b', TRUE, FALSE, NULL),
        ('corridor_e', 'Another dead end. The path is blocked by corrupted data.', NULL, NULL, NULL, 'corridor_c', TRUE, FALSE, NULL),
        ('junction_1', 'A crossroads. You can see three paths from here.', 'dead_end_2', 'corridor_f', 'treasure_room', 'corridor_a', FALSE, FALSE, NULL),
        ('junction_2', 'A large junction with multiple exits. Choose wisely.', 'corridor_f', 'dead_end_3', 'final_chamber', 'corridor_b', FALSE, FALSE, NULL),
        ('corridor_f', 'A winding path that leads deeper into the maze.', 'dead_end_4', 'secret_room', NULL, 'junction_1', FALSE, FALSE, NULL),
        ('dead_end_1', 'A dead end. You found nothing but dust and old queries.', NULL, NULL, NULL, 'corridor_a', TRUE, FALSE, NULL),
        ('dead_end_2', 'Another dead end. The walls are covered in error messages.', NULL, NULL, NULL, 'junction_1', TRUE, FALSE, NULL),
        ('dead_end_3', 'A dead end with a broken server. You must backtrack.', NULL, NULL, NULL, 'junction_2', TRUE, FALSE, NULL),
        ('dead_end_4', 'The final dead end. Nothing here but disappointment.', NULL, NULL, NULL, 'corridor_f', TRUE, FALSE, NULL),
        ('treasure_room', 'You found a treasure room! But the door is locked. You need a key from the secret room.', NULL, NULL, NULL, 'junction_1', FALSE, FALSE, NULL),
        ('secret_room', 'A hidden room with a golden key! Take it and find the treasure room.', NULL, NULL, NULL, 'corridor_f', FALSE, FALSE, 'KEY'),
        ('final_chamber', 'The final chamber! You have successfully navigated the maze. The secret base is revealed.', NULL, NULL, NULL, 'junction_2', FALSE, TRUE, '${room3Base}')
      ON CONFLICT (node_id) DO UPDATE SET 
        description = EXCLUDED.description,
        left_path = EXCLUDED.left_path,
        right_path = EXCLUDED.right_path,
        forward_path = EXCLUDED.forward_path,
        back_path = EXCLUDED.back_path,
        is_dead_end = EXCLUDED.is_dead_end,
        is_exit = EXCLUDED.is_exit,
        secret_part = EXCLUDED.secret_part
    `);

    // Create SQLite database for Room 3 part discovery
    const fs = require('fs');
    const { execSync } = require('child_process');
    const sqlitePath = path.join('data', 'room3.sqlite');
    try {
      if (!fs.existsSync('data')) {
        fs.mkdirSync('data', { recursive: true });
      }
      if (fs.existsSync(sqlitePath)) {
        fs.unlinkSync(sqlitePath);
      }
      // Build SQL to create and populate
      const sql = `
CREATE TABLE r3_parts (name TEXT, value TEXT);
INSERT INTO r3_parts(name, value) VALUES
  ('readme', 'Use SELECT to explore this database.'),
  ('hint', 'The correct row has name=part2'),
  ('part2', '${room3Part2}'),
  ('decoy1', '77'),
  ('decoy2', '42'),
  ('decoy3', '00');
`;
      // Write temp sql file and import with sqlite3 CLI
      const tmpSql = path.join('data', 'room3_seed.sql');
      fs.writeFileSync(tmpSql, sql);
      try {
        execSync(`sqlite3 ${sqlitePath} < ${tmpSql}`);
      } catch (e) {
        console.warn('⚠️ sqlite3 CLI not found. Skipping SQLite seed.');
      } finally {
        try { fs.unlinkSync(tmpSql); } catch (_) {}
      }
    } catch (e) {
      console.warn('⚠️ Failed to prepare SQLite DB for Room 3:', e.message);
    }

    // Write solutions to SECRET.txt file
    const secretContent = `# Escape Room Solutions (Generated: ${new Date().toISOString()})
ROOM1_TOKEN=${room1Token}
ROOM2_CODE=${room2Code}
ROOM3_CODE=${room3Code}
API_KEY=${apiKey}

# Git puzzle piece (static)
GIT_PIECE=HISTORY-KEY
DB_PIECE=GIT-HISTORY
`;
    
    fs.writeFileSync('SECRET.txt', secretContent);
    console.log('✅ Database seeded with random solutions (saved to SECRET.txt)');
    await pool.end();
  } catch (err) {
    console.error('Error seeding database:', err);
    process.exit(1);
  }
}

seedDatabase();


