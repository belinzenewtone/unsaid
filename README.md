# Unsaid

> Privacy-first anonymous emotional expression and real-time connection.

A private account, an anonymous public identity. Calmer than social media. Safer than a public forum. A quiet, human space to say what you can't say anywhere else.

## What's inside

```
.
├── apps/
│   ├── web/      Next.js 15 (App Router) - public product
│   ├── admin/    Next.js 15 - moderation console
│   └── mobile/   React Native + Expo (iOS / Android)
├── packages/
│   ├── api-client/   Typed client shared by web/mobile/admin
│   ├── design-tokens/ Single source of truth for color/radius/space
│   ├── types/        Shared domain types
│   └── validation/   Zod schemas shared by client + server
├── backend/      FastAPI + SQLAlchemy + Redis
├── docker-compose.yml
└── turbo.json
```

## Quick start

### 1. Bring up Postgres + Redis

```bash
docker compose up -d postgres redis
```

### 2. Backend

```bash
cd backend
python -m venv .venv && .venv\Scripts\activate   # or source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

Backend → http://localhost:8000  
OpenAPI → http://localhost:8000/docs

### 3. Web

```bash
cd apps/web
cp .env.example .env.local
pnpm install
pnpm dev
```

Web → http://localhost:3000

### 4. Admin (separate port)

```bash
cd apps/admin
cp .env.example .env.local
pnpm install
pnpm dev
```

Admin → http://localhost:3001  
Sign in with an account whose `is_admin` flag is `true`. For local dev, set it directly in the database after signup:

```sql
update accounts set is_admin = true where email = 'you@example.com';
```

### 5. Mobile (Expo)

```bash
cd apps/mobile
pnpm install
pnpm dev          # starts Metro
# scan the QR with Expo Go, or:
pnpm android
pnpm ios
```

## Architecture

```
            ┌─────────────────────┐
            │       CDN / WAF     │
            └──────────┬──────────┘
                       │
        ┌──────────────┼──────────────┐
        ▼              ▼              ▼
   Next.js Web   React Native    Admin (Next.js)
        │              │              │
        └──────┬───────┴──────┬───────┘
               ▼              ▼
        FastAPI  ◄────►   PostgreSQL
        (REST + WS)         (source of truth)
               │
               ▼
            Redis (matching queues, rate limits, ephemeral state)
```

## Core principles

- **Privacy first** - your real email and name are never shown publicly.
- **No popularity economy** - reactions are emotional, not metric.
- **Emotional safety** - calm defaults, conservative moderation, AI is an assistant, not an authority.
- **Honest anonymity** - we tell you exactly what we collect and what we never do.

## Implementation phases (matches the plan)

| Phase | Status | Notes |
| --- | --- | --- |
| 0 - Product definition | done | This README + design tokens |
| 1 - Design system | done | Tokens, shadcn-style primitives, mobile equivalents |
| 2 - Foundation | done | Monorepo, auth, anonymous identity, API |
| 3 - Community MVP | done | Posts, replies, reactions, feed, rooms |
| 4 - Safety | done | Moderation pipeline, PII detection, admin console |
| 5 - Realtime | done | WebSocket conversations |
| 6 - Matching | done | Redis queue, deterministic pairing |
| 7 - Mobile | done | Expo app (web parity for MVP) |
| 8 - AI | stub | Reflection endpoint; plug in OpenAI key to enable |
| 9 - Monetization | stub | Stripe stubs - add keys to enable |

## Testing

```bash
# Backend
cd backend && pytest

# Web e2e (requires web + backend running)
cd apps/web && pnpm test:e2e
```

## Environment variables

### Backend (`backend/.env`)
```
DATABASE_URL=postgresql+asyncpg://unsaid:unsaid@localhost:5432/unsaid
REDIS_URL=redis://localhost:6379/0
JWT_SECRET=replace-with-32+-char-secret
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
STRIPE_SECRET_KEY=        # optional
STRIPE_WEBHOOK_SECRET=   # optional
OPENAI_API_KEY=           # optional - enables AI reflection
```

### Web (`apps/web/.env.local`)
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_WS_BASE_URL=ws://localhost:8000
```

### Admin (`apps/admin/.env.local`)
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

### Mobile (`apps/mobile/.env`)
```
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000
```

## Privacy at a glance

- We **never** display your email or real name publicly.
- Your **private journal** is never sent to analytics and never appears in community queries.
- Posts are **soft-deleted** when you delete them; community replies are preserved for context unless you ask for them too.
- Account deletion removes your private data and soft-deletes your community contributions.
- AI features are off by default and clearly labeled when on.

## License

Proprietary - all rights reserved.
