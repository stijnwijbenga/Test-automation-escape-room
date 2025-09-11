## Test Automation Escape Room

Welcome! This local escape room challenges test automation engineers to solve puzzles using UI automation (Cypress or Playwright), API calls, SQL, and Git.

### Requirements
- Node.js 18+
- npm

### Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Seed the local SQLite database:
   ```bash
   npm run seed
   ```
3. Start the server:
   ```bash
   npm run dev
   # or
   npm start
   ```
4. Open http://localhost:3000

### Rooms
- Room 1 (UI): Find a hidden token in the DOM. Tools: DevTools, Cypress, Playwright.
- Room 2 (API): Call an authenticated endpoint with the token and header. Tools: curl/Postman/httpie.
- Room 3 (SQL): Query the local SQLite DB to get the next code.
- Git clue: There is a hidden hint in the git history. Inspect commits and deleted files.

### Helpful Commands
- Open SQLite CLI:
  ```bash
  npm run db:cli
  ```
  Example query:
  ```sql
  .headers on
  .mode column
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


