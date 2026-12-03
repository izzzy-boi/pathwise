# PathWise

A web app that helps Software Engineering students find a career track that fits them and follow it step by step.

## Folders

```
pathwise/
  backend/     Express API + Prisma + PostgreSQL   (runs on http://localhost:4000)
  frontend/    React + Vite + Tailwind CSS          (runs on http://localhost:5173)
```

## Run it locally

You need Node.js and a PostgreSQL database.

### 1. Backend

```
cd backend
npm install
copy .env.example .env        (Mac/Linux: cp .env.example .env)
```
Open `.env` and set `DATABASE_URL` and `JWT_SECRET`. For AI matching, set `LLM_API_KEY` to a Gemini API key and keep `LLM_MODEL=gemini-4-carbon`. Then:
```
npx prisma migrate dev
npx prisma generate
npm run seed
npm run dev
```
Check it: open http://localhost:4000/health and you should see `{"status":"ok"}`.

### 2. Frontend (in a second terminal)

```
cd frontend
npm install
copy .env.example .env        (Mac/Linux: cp .env.example .env)
npm run dev
```
Open http://localhost:5173. The home page should show **API status: connected**.

## Team rules

- Never work on `main`. Create a branch: `git checkout -b feature/short-name`.
- Pull before you start: `git pull origin main`.
- Open a pull request and ask one person to review before merging.
- Never commit `.env`. Share only `.env.example`.
- Use `npm ci` instead of `npm install` after pulling, so everyone has the same package versions.
- Do not install `prisma@latest`. The backend uses Prisma 6, pinned in `backend/package.json`.
- Only the backend engineer changes `backend/prisma/schema.prisma`.