# Albanian Mahjong

Live demo: [https://mahjong-jord1.vercel.app](https://mahjong-jord1.vercel.app) · default locale: [https://mahjong-jord1.vercel.app/sq](https://mahjong-jord1.vercel.app/sq)

Shqip: [README.sq.md](README.sq.md)

Mahjong solitaire progressive web app with an Albanian default locale. The client generates each board, stores guest progress in IndexedDB, and syncs signed-in scores to Supabase through Clerk-protected API routes.

## Summary

The player matches free tiles until the board is empty. A tile is free when nothing covers it and at least one horizontal side is open. Levels are generated in the browser from a seed and a difficulty tier. Guest play works without an account. Sign-in adds cloud totals and a leaderboard. After the production build, a service worker caches the app so play can continue offline.

The default locale is Albanian (`sq`). English (`en`) is also available. Locale prefixes are always present in the URL.

## Features

### Procedural levels and solvability

`generateLevel` in `lib/game/generator.ts` builds a layered layout, then assigns faces so a full clear exists.

Layout construction (`lib/game/layouts/responsive.ts`) places a rectangular base sized to the play-area aspect ratio, then stacks smaller layers. Each upper layer is an eroded subset of the layer below, so every stacked tile sits on support and the lower outer ring stays uncovered.

Face assignment simulates a solve on a blank board. On each step the generator takes two tiles that are free at the same moment, records them as a pair, and removes them. Replaying that order in the live game is always a legal pair of free matching tiles, so the board can be cleared. The generator uses the same `getFreeTiles` rules as play. If a simulation strands, that attempt is discarded and another seed variant is tried.

The generator keeps several solvable candidates and scores each one from careless random playouts, tile coverage, and the share of tiles free at the start. It keeps the candidate whose score is closest to the tier target. Vitest checks generated boards with `verifySolvable` in `lib/game/solver.ts`.

A generated board is solvable when the player follows a clearing order. Random matching can still strand a board. That trap rate is one of the difficulty signals.

### Difficulty

Four tiers live in `lib/game/tiers.ts`:

| Tier | Tiles | Max layers | Base points |
| --- | --- | --- | --- |
| Beginner | 72 | 2 | 100 |
| Normal | 96 | 3 | 250 |
| Hard | 120 | 4 | 500 |
| Very hard | 144 | 5 | 1000 |

Higher tiers use more unique faces, more stacked layers, more separate peaks, and a stronger bias toward placing the two tiles of a pair far apart in plane and depth.

### Scoring

`calcPoints` awards `max(10, basePoints + timeBonus - hintPenalty)`.

- `timeBonus` is one point per unused second under five minutes.
- `hintPenalty` is 20 percent of the tier base points when the player used a hint.
- The HUD shows the tier base. The win overlay shows the computed total.

Flower tiles match any other flower. Season tiles match any other season. Other faces match only the same face.

### Guest mode

Guest play stores a guest id in `localStorage` and writes progress plus queued runs to IndexedDB (`mahjong-albania`) through the `idb` library. Guest totals and completed-level counts stay on the device until a later sign-in merge.

### Clerk authentication

Clerk provides sign-in and sign-up. `middleware.ts` runs Clerk with next-intl. Public pages include home, play, leaderboard, profile, sign-in, and sign-up. `/api/leaderboard` is a public API route. Other `/api` routes require a signed-in user.

### Supabase sync and leaderboard

Signed-in completed runs post to `/api/sync/run`. The route creates a `profiles` row when needed, inserts a `game_runs` row, and adds the earned points to `profiles.total_points`.

On sign-in, `SyncOnMount` posts local guest points and level counts to `/api/sync/merge-guest`. The server adds the guest points to the profile total. Guest level counts are accepted by the route and are not stored on the profile.

`GET /api/leaderboard` returns the top 50 profiles by `total_points` and revalidates every 60 seconds. The leaderboard page loads that table only for a signed-in user.

Server routes use the Supabase service role key. The browser never talks to Supabase directly.

### Offline PWA

`@serwist/next` builds `public/sw.js` from `app/sw.ts`. The service worker registers only in production. The web app manifest uses `display: standalone` and starts at `/sq`. An offline banner appears when `navigator.onLine` is false. Board generation and matching run on the client, so a loaded session can continue without a network. Pending signed-in runs flush when the browser comes back online.

### Localization and tiles

`next-intl` loads `messages/sq.json` and `messages/en.json`. The header switches locale and toggles light or dark theme.

Tiles render as DOM nodes with CSS. `.tile-3d` uses stacked box shadows for thickness. Higher layers shift up and left so stacked tiles remain visible. Framer Motion animates matched tiles as they leave the board.

## Tech stack

- Next.js 16 (App Router) and React 19
- TypeScript
- Tailwind CSS 4
- next-intl
- Clerk (`@clerk/nextjs`)
- Supabase (`@supabase/supabase-js`)
- IndexedDB via `idb`
- Serwist (`@serwist/next`)
- Framer Motion
- Vitest

## Architecture and data flow

Play is offline-first. The board, match rules, scoring, and guest totals live in the browser. Cloud writes happen only for a signed-in user, and only through Next.js route handlers.

```
Player selects a free tile
        |
        v
GameClient generates the board locally from tier + seed + aspect
        |
        v
Match / hint / pause stay in client state
        |
        v
Win -> calcPoints
        |
        +--> IndexedDB guest progress (always)
        |
        +--> signed in and online? POST /api/sync/run
        |         |
        |         +--> Clerk auth
        |         +--> Supabase service client
        |         +--> profiles + game_runs
        |
        +--> otherwise queue the run in IndexedDB
                  |
                  v
         online event / mount -> flush queue to /api/sync/run

Sign-in -> POST /api/sync/merge-guest with local guest totals
Leaderboard UI -> GET /api/leaderboard -> profiles ordered by total_points
```

`recordCompletedRun` tries the sync endpoint first when the user is signed in and the browser is online. A failed or skipped request stores the run in the `pendingRuns` store. `flushPendingRuns` posts queued runs in creation order and deletes a run only after a successful response.

Supabase row level security is enabled on `profiles` and `game_runs`. The migration grants public `SELECT`. Inserts and updates go through the service role on the server.

## Local development

```bash
npm install
```

Create `.env.local` in the project root and set the variable names listed below.

```bash
npm run dev
```

Open [http://localhost:3000/sq](http://localhost:3000/sq). The root path redirects to `/sq`.

Other scripts from `package.json`:

```bash
npm test
npm run lint
npm run build
npm start
```

`npm test` runs Vitest, including generator checks that every sampled tier and aspect produces the expected tile count, at least one stacked layer, and a solvable board.

The service worker is disabled while `NODE_ENV` is `development`.

## Environment variables

Names only. Keep values in `.env.local` and in the Vercel project settings.

Required for Clerk:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`

Required for Supabase server routes:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Optional:

- `NEXT_PUBLIC_APP_URL` — metadata base URL. The app falls back to `http://localhost:3000`.

## Supabase migration

In the Supabase SQL editor, run:

`supabase/migrations/001_initial.sql`

The migration creates `profiles` and `game_runs`, indexes `game_runs.profile_id` and `profiles.total_points`, enables row level security, and adds public read policies used by the leaderboard.

## Deployment on Vercel

1. Import the repository into Vercel. `vercel.json` sets the Next.js framework and the `fra1` region.
2. Add the environment variable names listed above.
3. In Clerk, add the Vercel deployment domain as an allowed origin.
4. In Supabase, use the project URL and the service role key on Vercel. Keep the service role key on the server.
5. Apply `supabase/migrations/001_initial.sql` before signed-in sync and the leaderboard can persist data.

## Project structure

```
app/                 App Router pages, API routes, manifest, service worker
app/[locale]/        Localized home, play, leaderboard, profile, auth pages
app/api/             Profile, leaderboard, run sync, guest merge
components/game/     Board, 3D tiles, game client
components/ui/       Header, navigation, PWA registration, sync, theme
i18n/                next-intl routing and request config
lib/game/            Generator, geometry, engine, solver, tiers, scoring
lib/storage/         IndexedDB guest store and pending-run sync
lib/supabase/        Service client and profile helpers
messages/            Albanian and English UI strings
supabase/migrations/ Initial SQL schema
public/              Static assets and web manifests
```
