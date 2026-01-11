# Quiz App Prototype (Express + Postgres + React)

What this prototype includes
- User registration and login (bcrypt password hashing, JWT tokens).
- Create quizzes (authenticated).
- Shareable quiz links: GET the quiz by `share_id` (public).
- Submit answers: POST to `/api/quizzes/:share_id/submit`. Submissions recorded in DB.
- If logged in when submitting, the submission is associated with the user. Otherwise saved as anonymous unless configured otherwise.
- Owner can list scores for their quiz.

Quick start (Docker)
1. Copy the .env file for the server:
   - cd server
   - cp .env.example .env
   - Optionally edit `.env` (JWT_SECRET, REQUIRE_AUTH_TO_SUBMIT)

2. Start services:
   - docker-compose up --build

3. Open the frontend:
   - http://localhost:5173

Important environment options
- In server/.env:
  - DATABASE_URL (the docker-compose uses postgres service; default in .env.example is correct)
  - JWT_SECRET — change in production
  - REQUIRE_AUTH_TO_SUBMIT — "true" to force login before submitting; default "false"

Notes
- This is a prototype for local development. Do NOT use the defaults for production (change JWT secret, use HTTPS, add rate-limiting, add validation).
- The DB init script runs on first container start and creates tables.

What's next
- I can push this to a GitHub repo, add CI, or extend features (rich question types, per-question scoring weights, user profile pages, analytics).
- If you want, I can convert to Next.js + Prisma + NextAuth for a more integrated full-stack flow.

If you want me to push this exact scaffold to a repo, tell me the repo owner/name and I’ll create it.
