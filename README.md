# Tennis Match Tracker — Production Version

A production-leaning Vite + React app for tracking tennis matches, reviewing trends, saving notebook reflections, syncing to Supabase, and chatting with an AI coach through a server-side API route.

## Features

- Match stats tracking
- Notebook / reflection fields
- Match history and trends
- UTR trend chart
- Optional Supabase cloud sync
- AI coach chat through a backend route
- Safe fallback behavior when env vars are missing

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown by Vite.

## Environment variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

### Optional Supabase cloud sync

Set these in `.env`:

```bash
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

If these are missing, the app still works and saves match history in local browser storage.

### AI chat backend

Set this on the server side:

```bash
OPENAI_API_KEY=your_openai_api_key
```

For local Vercel-style API testing, use:

```bash
vercel dev
```

If you only run `npm run dev`, the frontend works fully, but the AI chat endpoint will not be available unless you add your own local backend proxy.

## Deploy to Vercel

1. Push this project to GitHub.
2. Import it into Vercel.
3. Add the environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `OPENAI_API_KEY`
4. Deploy.

## Supabase setup

Run the SQL in:

```txt
supabase/schema.sql
```

This demo schema enables anonymous read / insert / delete so the project works quickly. Tighten the policies before using it with real users.

## Why the OpenAI key stays server-side

OpenAI recommends keeping API keys out of browsers and other client-side apps and storing them in environment variables instead. The AI chat route in `api/tennis-coach-chat.js` follows that pattern.
