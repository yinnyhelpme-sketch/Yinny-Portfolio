# YinnyDinny — Roblox Game Portfolio & Statistics Dashboard

A Next.js 16 portfolio built from the supplied 10-page portfolio brief. It includes responsive portfolio sections, game discovery from Roblox URLs, linked game profiles with shared-element transitions, public statistics, comparisons, optional historical storage, and optional Roblox Open Cloud analytics.

## What is included

- Home, Games, Statistics, Experience, and About sections.
- Twelve Discord community experience cards with the supplied roles, member counts, game notes, CCU ranges, and separate Discord/Roblox links.
- Role filters for Owner, Administrator, Community Manager, Moderator, and Former positions.
- Smooth expanding card-to-profile transitions powered by Framer Motion.
- Automatic discovery from the four Roblox community URLs and the standalone Home Alone: Anomalies game URL in the supplied brief. Each group import currently reads the public endpoint’s first page (up to 50 games); add a specific game URL from Manage to include a game beyond that page.
- Public Roblox metadata and counters where Roblox returns them: title, description, creator, icon, thumbnail, total visits, current players, favorites, votes, and like ratio.
- Search, sorting, game comparison, and responsive layouts.
- Add a Roblox game URL or community URL from the Manage dialog. Community URLs import their public experiences.
- Optional PostgreSQL snapshots and Vercel Schedules refreshes.
- Optional Open Cloud analytics for DAU, visits over time, and D1 retention when the API key has permission for that exact universe.
- The source image assets from page 10 of the supplied PDF are in `public/assets/`.

## Important source limitations

The older portfolio sites mentioned in the brief could not be retrieved from this build environment. The PDF did provide the following Roblox destinations, which are included exactly. The Discord invitation links and supplied community details were added from the follow-up information provided by the portfolio owner:

| Portfolio entry | URL type | Included destination |
|---|---|---|
| Dovetail Studios | Roblox community | `https://www.roblox.com/communities/993975684/Dovetail-Studios#!/about` |
| Home Alone: Anomalies | Roblox experience | `https://www.roblox.com/games/87468080405188/Home-Alone-Anomalies` |
| 1+ Speed Hub | Roblox community | `https://www.roblox.com/communities/212251875/1-Simulator#!/about` |
| Big Cluck Studios | Roblox community | `https://www.roblox.com/communities/348801278/Big-Cluck-Studios#!/about` |
| ILGames x Eggs | Roblox community | `https://www.roblox.com/communities/187288153/ILGames-x-Eggs#!/about` |

The four community URLs are used to discover public games automatically. They are not treated as game URLs. Confirmed Discord invite URLs are included for Dovetail Studios and 1+ Speed Hub in the studio cards. The separate Experience page contains all twelve Discord communities supplied by the portfolio owner. Each card has its server invitation, role, and stated member count. Game details and CCU ranges are shown only where supplied. The confirmed Roblox destinations are attached separately where available; missing game links are not guessed. Prehistoric Farm and Gardening Odyssey both point to the supplied shared Roblox group URL. Their supplied group artwork is included separately in `public/assets/prehistoric-farm-icon.png` and `public/assets/gardening-odyssey-icon.png`; both files are used as provided/cropped for their respective cards.

### Discord experience entries

| Community | Role | Stated size | Additional details |
|---|---|---:|---|
| Blockadain Assistance of Doom | Owner | 2.4K | — |
| 1+ Speed Hub | Administrator | 2.2K | Roblox group link included |
| Home Alone | Community Manager | 1K | Home Alone; 1K–5K average CCU; Roblox game link included |
| Hallways | Community Manager | 75+ | Upcoming game |
| Qcold Studio | Community Manager | 40+ | Coin Clicker; Discord server built by the portfolio owner |
| Pawlo’s Studio | Moderator | 7K | — |
| Merge A Nuke | Former (resigned) | 15K | Former position |
| The Battlefront | Moderator | 5.4K+ | — |
| Break and Steal An Egg! | Moderator | 90K+ | 50K–150K+ average CCU |
| Dovetail Studios | Community Manager | 35+ | Roblox group link included |
| Prehistoric Farm | Trial Moderator | 30K+ | Supplied icon; shared Roblox group link |
| Gardening Odyssey | Trial Moderator | 2K+ | Same Roblox group as Prehistoric Farm |

These are portfolio details provided by the owner, not live-synced Discord membership or Roblox analytics. The Experience page uses initials-based marks for entries without a supplied icon. Member totals and CCU ranges remain labeled as owner-supplied information.

## Run locally

Use Node.js 20.9 or newer. The project is configured for Next.js 16.5.1 and React 19.3.1.

```bash
npm install
cp .env.example .env.local
npm run dev
```

The portfolio can retrieve public Roblox information without a Roblox API key. Without `DATABASE_URL`, the Manage dialog can discover experiences for the current browser session, but it cannot permanently save them or build historical charts.

## Persistent storage

1. Create a PostgreSQL database (Neon or another Vercel-compatible PostgreSQL provider works).
2. Set `DATABASE_URL` in `.env.local` and in Vercel Project Settings → Environment Variables.
3. Generate a long random `PORTFOLIO_ADMIN_TOKEN` and set it in both places.
4. Run:

```bash
npx prisma db push
```

5. Restart the development server or redeploy.
6. Open **Manage portfolio**, paste a Roblox URL, and enter the admin token to save the discovered game(s).

The admin token is checked by server routes and is not embedded in the client bundle. It is entered into the dialog only for the save request and is not written to browser storage.

## Scheduled updates on Vercel

The included `vercel.json` uses Vercel **Schedules** (the newer scheduling feature) to invoke `/api/cron/refresh` on a nominal 90-minute cadence with GET requests. Cron expressions cannot express a repeating 90-minute interval in one five-field expression, so the project uses two staggered schedules targeting the same endpoint:

- `portfolio-refresh-a`: `0 */3 * * *` (00:00, 03:00, 06:00, and so on, UTC).
- `portfolio-refresh-b`: `30 1,4,7,10,13,16,19,22 * * *` (01:30, 04:30, 07:30, and so on, UTC).

Together, the two schedules create 16 nominal refreshes per day, spaced 90 minutes apart, including across midnight. Hobby schedules have a 15-minute jitter window, so runs are not guaranteed to occur at the exact scheduled minute or at precisely 90-minute intervals. The 90-minute cadence is therefore approximate. On a 30-day month, this setup uses about 480 scheduled runs, assuming every scheduled run is dispatched and there are no additional schedule runs in the same Vercel team. Hobby currently allows 5,000 schedule runs per billing period; schedules are in beta and Vercel may change these limits.

Set `CRON_SECRET` in Vercel Environment Variables. Because these schedules use HTTP path targets, Vercel authorizes the scheduled requests using `Authorization: Bearer <CRON_SECRET>` and the refresh route validates it before doing any work. Keep this secret private. No `@vercel/schedules` SDK is needed for this path-target setup.

The refresh route rediscovers public experiences from the configured groups and standalone Home Alone place, refreshes known games, and stores snapshots. Both schedules use UTC. Deploy with PostgreSQL configured before relying on scheduled history. After deployment, check the Schedules page in your Vercel project to confirm both `portfolio-refresh-a` and `portfolio-refresh-b` are registered and active. If either appears duplicated from an earlier deployment, disable or remove the obsolete schedule in the Vercel dashboard.

## Roblox Open Cloud analytics

The public endpoints used for basic game metadata do not need your Open Cloud key. For private creator analytics such as Daily Active Users, retention, and dimensions such as Country or Platform:

1. Create an API key in the Roblox Creator Dashboard.
2. Add each experience you are authorized to manage to the key's access permissions.
3. Grant the `universe.analytics:read` operation in the `universe-analytics` system.
4. Set `ROBLOX_OPEN_CLOUD_API_KEY` in `.env.local` and Vercel Environment Variables.
5. Set `ROBLOX_ANALYTICS_UNIVERSE_IDS` to a comma-separated list of the universe IDs that the key is authorized to query.
6. Trigger a scheduled refresh.

Roblox documents the Analytics Query API at:
https://create.roblox.com/docs/cloud/guides/analytics

An API key does not grant access to analytics for every Roblox experience. It must be authorized for the specific universe. If Roblox returns a permission or availability error for one experience, the dashboard keeps its public counters and leaves private analytics unavailable. No values are fabricated.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | For saved games/history | PostgreSQL connection string |
| `PORTFOLIO_ADMIN_TOKEN` | For adding/removing saved entries | Protects portfolio management routes |
| `CRON_SECRET` | For scheduled refresh | Protects the HTTP path target used by Vercel Schedules |
| `ROBLOX_OPEN_CLOUD_API_KEY` | Optional | Authorized creator analytics |
| `ROBLOX_ANALYTICS_UNIVERSE_IDS` | Optional | Explicit allow-list of universes to query with the analytics key |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical site URL metadata |

## Useful routes

- `GET /api/portfolio` — discovers current configured group games and the featured standalone experience.
- `POST /api/roblox/discover` — resolves a Roblox game or group URL without saving it.
- `GET /api/games` — lists saved games (database required).
- `POST /api/games` — imports and saves games (admin token + database required).
- `GET /api/games/:id/history?range=30d` — returns stored snapshots and analytics.
- `GET /api/cron/refresh` — protected Vercel Schedules refresh target.

## Build and deploy

```bash
npm run typecheck
npm run build
```

Import this folder into Vercel, select Next.js, set the environment variables above, and deploy. After the database is configured, run `npx prisma db push` once from your local project. Do not commit `.env.local` or share your admin/API secrets.

## Technical notes

- Next.js 16 App Router + React 19 + TypeScript.
- Framer Motion for shared-layout transitions.
- Recharts for history charts.
- Prisma + PostgreSQL for saved experiences, snapshots, and analytics points.
- Roblox API calls happen in server routes. Secrets are never placed in browser code.
- A missing statistic is rendered as **Unavailable**, not `0`.
