# QayerdaPolya ⚽🏀

Find sports fields, organize games, and meet players across Uzbekistan — on the web and in Telegram.

QayerdaPolya helps people discover football fields and basketball courts near them,
see real prices, photos, phone numbers and directions, and post or join pickup
matches happening tonight.

## Features

- **Field discovery** — browse every venue by city, sport and price, as a list or on an interactive map.
- **Field pages** — photos, amenities, price, phone, directions (Google / Yandex) and nearby open matches.
- **Pickup matches** — post a game when you're short on players, or join one in your city in one tap.
- **Telegram bot** — the whole catalog in your pocket: search by city, save favorites, get directions and create matches, in Uzbek, Russian and English.
- **Venue suggestions** — anyone can suggest a missing field; admins review and publish.
- **Admin panel** — manage venues, suggestions and content.

## Tech stack

- **Framework:** [TanStack Start](https://tanstack.com/start) (React 19 + Vite)
- **Styling:** Tailwind CSS v4 + shadcn/ui
- **Maps:** Leaflet + OpenStreetMap / CARTO tiles
- **Backend & auth:** [Supabase](https://supabase.com) (Postgres, RLS, Auth)
- **Bot:** Telegram Bot API webhook (serverless)
- **Hosting:** [Lovable](https://lovable.dev) Cloud

## Getting started

```bash
npm install
npm run dev
```

The app runs at `http://localhost:8080`.

### Environment

Copy the required Supabase variables into a `.env` file (never commit it):

```
SUPABASE_URL=...
SUPABASE_PUBLISHABLE_KEY=...
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

Server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_API_KEY`, `LOVABLE_API_KEY`)
are configured in the hosting environment and are read from `process.env` — they are
never hardcoded in the source.

## Project structure

```
src/
  routes/        # pages: landing, /fields, /fields/$id, /map, /matches, /suggest, /admin
                 # + api/public/telegram/webhook.ts (the Telegram bot)
  components/    # UI (shadcn) + site chrome and map
  lib/           # server functions (venues, matches, suggestions, public data)
  integrations/  # Supabase clients & auth
supabase/
  migrations/    # database schema & row-level security
```

## License

Proprietary — all rights reserved.
