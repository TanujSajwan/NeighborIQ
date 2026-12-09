# NeighborIQ — Client

This is the frontend for NeighborIQ, our neighborhood safety and real estate
research tool for CIS 5500. It's a React + Vite app that talks to our
Express API (`server/routes.js` + `server/server.js`) over REST.

## What we've built so far

- **Dashboard (`/`)** — our main page. A state/city/year filter bar drives
  five cards, each backed by a different query from our Milestone 3 doc:
  - Safe Haven Search (Query 1)
  - Crime seasonality (Query 3 — our first working route)
  - City leaderboard (Query 6)
  - County demographics (Query 7)
  - Crime trend, year over year (Query 10)
- **Safe Haven Search, Neighborhood, Crime, Trends** — already routed and
  in the sidebar nav, each showing a "coming soon" panel listing which
  queries it'll use. This is our blueprint for the rest of the app, so we
  can build these out one at a time without touching the nav or routing
  again.

Every card tries its real endpoint first. If a route isn't built yet (or
it errors), the card falls back to bundled sample data and shows a small
notice saying so — that way whoever's working on the frontend isn't
blocked waiting on backend routes, and whoever's demoing the app doesn't
have to explain away a blank dashboard.

## Prerequisites

- Node.js and npm
- `server/config.json` filled out with our RDS credentials (this file is
  gitignored on purpose since it holds a live DB password — grab it from
  whoever set up the database if you don't have it locally)

## Setup

We keep this `client` folder as a sibling of `server`:

```
CIS550Project/
  server/
  client/
```

1. Install dependencies:
   ```bash
   cd client
   npm install
   ```

2. Point the client at our API. Copy the env example and edit it if our
   server isn't running on the default port (this step isn't needed and can you can just make a .env i just wanted to store the link as a backup and git ignore the real file but only one file is neeed):
   ```bash
   cp .env.example .env
   ```
   `.env` just needs:
   ```
   VITE_API_BASE_URL=http://localhost:8080
   ```
   This should match `server_port` in `server/config.json`.

3. Run both sides, in two terminals:
   ```bash
   # terminal 1 — backend
   cd server
   node server.js

   # terminal 2 — frontend
   cd client
   npm run dev
   ```
   Vite prints a local URL, usually `http://localhost:5173`.

CORS is already handled — `server.js` has `cors({ origin: '*' })`, so no
backend changes are needed there.

## Building out the rest of the app

To wire up a route that's still on sample data (Ex. Safe Haven Search):

1. Add the SQL handler to `server/routes.js`, following the pattern we
   used for `crime_seasonality`
2. Register it in `server/server.js`:
   `app.get('/safe_haven_search', routes.safe_haven_search);`
3. Reload the Dashboard — that card picks it up automatically, the sample
   data message disappears, and we'll have real data!
4. When we're ready to build a full page out (not just its Dashboard
   preview card), swap that page's `ComingSoon` component for real
   components under `src/components/` — nav and routing stay as-is.

## Production build

```bash
npm run build   # outputs to client/dist
npm run preview # sanity-check the production build locally
```

## Project structure

```
client/
  src/
    api/            axios client + one function per query endpoint
    data/           bundled sample data (fallback only)
    components/
      layout/       sidebar + page shell
      ui/            card, filter bar, safety signal badge, loading/empty states
      dashboard/     the five query-backed cards
    pages/           Dashboard (live) + four coming-soon stubs
```
