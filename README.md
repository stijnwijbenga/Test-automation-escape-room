## Test Automation Escape Room

Welcome! This local escape room challenges test automation engineers to solve puzzles using UI automation (Cypress or Playwright), API calls, SQL, and Git.

### Requirements
- Node.js 18–20 LTS (Intel/Apple Silicon)
- npm

### Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the local Postgres database (Docker) on host port 55432:
   ```bash
   npm run docker:up
   ```
3. Seed the database with randomized solutions:
   ```bash
   npm run seed
   ```
   This generates random solutions and saves them to `secret.txt` (gitignored).
4. Start the server:
   ```bash
   npm run dev
   # or
   npm start
   ```
### Troubleshooting (Intel Mac dlopen / incompatible architecture)
If you see a dlopen error related to `sqlite3` on Intel Macs:
1) Rebuild sqlite3 from source:
   ```bash
   npm rebuild sqlite3 --build-from-source
   ```
2) Ensure Node 18–20 LTS is used (nvm recommended):
   ```bash
   nvm install --lts && nvm use --lts
   npm ci || npm install
   ```
3) If Rosetta is involved (Apple Silicon running Intel terminal), open a native Intel Terminal or reinstall Node for your architecture.
4) If issues persist, remove native cache and reinstall:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

5. Open http://localhost:3000

### Rooms (each has 3–4 steps)
- **Room 1 (UI)**: Find base token hidden 7 layers deep in DOM, inspect button pseudo-element for CSS suffix, fetch `/api/room1/fragment?i=3` for API fragment, assemble and submit.
- **Room 2 (API Maze)**: Three separate API puzzles - GET `/api/room2/puzzle1` (check headers for base code), GET `/api/room2/puzzle2` (navigate question maze by using each answer as the 'step' parameter for the next call), GET `/api/room2/puzzle3` (decode base64 for third part), then enter the complete code in the form.
- **Room 3 (SQL trail)**: Explore tables, query `clues` starting at `room3_start`, follow to `clue_a` then `clue_b`, query `secrets` for `door_code_3`, then enter the door code in the form.
- **Git clue**: Hidden hint in git history (tags/branches may help). Inspect commits and deleted files.

**Note**: Solutions are randomized on each `npm run seed` - check `secret.txt` for current values.

### Final Door
Open `/final.html` and provide your answers. 

### Helpful Commands
- Open psql (Postgres CLI):
  ```bash
  npm run db:cli
  ```
  Example queries:
  ```sql
  \\dt
  SELECT value FROM clues WHERE name = 'room3_start';
  SELECT value FROM secrets WHERE name = 'door_code_3';
  ```

### Test Tooling
- Cypress:
  - Run headless tests: `npm run test:cypress`
  - Open Cypress UI: `npx cypress open`
- Playwright:
  - Run tests: `npm run test:playwright`
  - Open report: `npx playwright show-report`

### Rules
- Everything runs locally; no external services are required.
- Use any test automation tools you like.
- Hints are available via the UI pages and `/api/*/hint` endpoints.

Enjoy, and good luck!




































- Room 1 token (e.g., `RED-2815`)
- Room 2 code (`BLUE-9073`)
- Room 3 code (`GREEN-5541`)
- DB phrase piece (`SELECT value FROM secrets WHERE name='final_phrase_part'`)
- Git phrase piece (look for `HISTORY-KEY` in tags/commit history)