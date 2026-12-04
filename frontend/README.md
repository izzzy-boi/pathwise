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
Open `.env` and set `DATABASE_URL` and `JWT_SECRET`. For AI matching and personal roadmap plans, set `LLM_API_KEY` to a Gemini API key. The default model is `gemini-3.5-flash-lite`, and you can set `LLM_MODEL` to a compatible Gemini model available to your project. Then run:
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

## Deploying the AI and broken link features

Apply `npx prisma migrate deploy` against the deployed database before starting the new API version, and run `npx prisma generate` in the backend build. Set `LLM_API_KEY` on the backend service. If `LLM_MODEL` is already set, use a model available to that Gemini project.

After deploying, answer onboarding questions as a student, open the top track match, and choose **Create my plan**. Check the study action on the first two roadmap steps. Report a resource link, then sign in as an admin and check **Broken link reports** in Resource Manager.

## Team rules

- Never work on `main`. Create a branch: `git checkout -b feature/short-name`.
- Pull before you start: `git pull origin main`.
- Open a pull request and ask one person to review before merging.
- Never commit `.env`. Share only `.env.example`.
- Use `npm ci` instead of `npm install` after pulling, so everyone has the same package versions.
- Do not install `prisma@latest`. The backend uses Prisma 6, pinned in `backend/package.json`.
- Only the backend engineer changes `backend/prisma/schema.prisma`.
