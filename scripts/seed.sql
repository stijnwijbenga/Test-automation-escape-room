CREATE TABLE IF NOT EXISTS secrets (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clues (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL
);

INSERT INTO secrets(name, value) VALUES
  ('door_code_1', 'RED-2815')
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO secrets(name, value) VALUES
  ('door_code_2', 'BLUE-9073')
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO secrets(name, value) VALUES
  ('door_code_3', 'GREEN-5541')
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO secrets(name, value) VALUES
  ('final_phrase_part', 'GIT-HISTORY')
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO clues(name, value) VALUES
  ('room3_start', 'Find table: clues. Then get clue_a')
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO clues(name, value) VALUES
  ('clue_a', 'SELECT value FROM clues WHERE name=''clue_b''')
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO clues(name, value) VALUES
  ('clue_b', 'Now look in secrets for door_code_3')
ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value;





