# غرفة العمليات — نظام تشغيل وكالة

Arabic RTL operations system: conversations, pipeline, offers, clients, tracking, finance, catalog,
appointments, agents with a live office map, company profile and rules, inquiry, settings.

## Stack
- Node.js (no framework) + PostgreSQL (`pg`)
- React + Vite front end, served by the same Node process
- Sessions: HttpOnly cookie, scrypt password hashing
- Agents: Gemini / Groq / OpenRouter (key stored server-side, set from Settings) with a local rules fallback

## Run locally
```
npm install
npm run build
DATABASE_URL=postgres://... ADMIN_SETUP_TOKEN=some-code npm start
```

## First run
Open `/` with `?token=<ADMIN_SETUP_TOKEN>` to create the admin account, then sign in.

## Environment
- `DATABASE_URL` — Postgres connection string
- `ADMIN_SETUP_TOKEN` — one-time code that allows creating the first admin
- `PORT` — provided by the host
