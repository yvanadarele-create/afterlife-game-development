# 10 — Backend: cloud saves, feedback, health

Status: **working, tested and live.** Tested locally in a browser (EN and FR) and with unit tests. Live on Vercel since 18 Dec 2026: `/api/health?check=1` returned `"storage":"verified"`.

## What it is

A small serverless backend that lives next to the game in `apps/web-prototype/api/`. Vercel runs each file as a Function. There is no database server, no accounts and no email. Payments run through Paystack, see `docs/13-shop.md`.

| Endpoint | Method | What it does |
|---|---|---|
| `/api/health` | GET | Reports that the API is up and whether storage is connected. `?check=1` also writes, reads and deletes a test file (max 6 times a minute). |
| `/api/save` | GET / PUT / DELETE | Downloads, uploads or deletes one cloud save. The save code goes in the `x-save-key` header. |
| `/api/feedback` | POST | Stores a bug report, idea or other note sent from the pause menu. |

Shared code is in `api/_lib/` (a leading underscore means Vercel does not make it a route):

- `store.js` holds the storage interface: a private Vercel Blob store in production and an in-memory store for tests and the dev server.
- `http.js` holds JSON helpers, the body-size limit, the rate limit and SHA-256.

## Cloud saves without accounts

- When the player turns cloud save on, the game makes a random 32-letter code (160 bits), shown as 8 groups of 4, like `ABCD-EFGH-…`.
- The code is the only key. The server never stores it: the file name is `saves/<sha256("afterlife-save:" + code)>.json`.
- Anyone who has the code can load or overwrite that save. Keeping it private is up to the player, and the game says so.
- The game uploads after saving, at most once a minute, plus whenever the player presses **Upload now**.
- On another device, the player chooses **Cloud save → I have a save code** on the title screen. The game shows the name, day and date of the cloud copy before anything is replaced.
- A lost code cannot be recovered. That is the trade-off for having no accounts and no personal data.
- Limits:
  - A save is at most 256 KB.
  - The state must be a JSON object.
  - The name is cut to 40 characters.

## Feedback

- Body: `{ kind: bug|idea|other, text (3–1000 characters), lang, area, version }`, capped at 8 KB, at most 5 a minute.
- Stored as `feedback/YYYY-MM-DD/<time>-<random>.json`.
- No IP address, name or email is stored, only "mobile" or "desktop" taken from the browser's user agent.
- **Where to read it:** Vercel dashboard → the `afterlife-game` project → Storage → `afterlife-saves` → browse `feedback/`.

## Privacy and safety (teen audience)

- No personal data is collected and there is no sign-up.
- Requests are rate-limited per IP address. This is best-effort only: it lives in memory, so each serverless instance counts separately. It stops accidental floods, not a determined attacker. If abuse ever happens, the fix is Vercel Firewall rules or a shared counter.
- The Blob store is **private**: files can only be read through the API, never by a public URL.

## Running it locally

```
node tools/dev-server.mjs 8790        # game + API on http://localhost:8790, in-memory storage
npm test                              # includes tests/api.test.js (7 API tests)
node tools/e2e/cloud.js en            # browser test (needs the dev server running)
```

With `BLOB_READ_WRITE_TOKEN` set, the dev server uses the real Blob store instead of memory.

The plain static preview (or the claude.ai artifact) has no API. There the game says cloud save is "not available" instead of offering buttons that would fail.

## Vercel setup

- Project `afterlife-game`, root directory `apps/web-prototype`; `apps/web-prototype/package.json` brings in `@vercel/blob`.
- The private Blob store `afterlife-saves` (region iad1) is connected to the project. Vercel added the `BLOB_READ_WRITE_TOKEN` environment variable for Production, Preview and Development. The token is never in the repository.
- Cost: the Blob free allowance on the Hobby plan easily covers saves of a few KB. Check Usage in the dashboard if the player count grows.

## Checking it live

`GET https://afterlife-game-one.vercel.app/api/health?check=1` should answer `"storage":"verified"`.

## Not done (on purpose)

- No accounts, password resets or social login: they need email or a provider, and consent handling for under-18s.
- No premium currency. The shop (premium and paid outfits) is described in `docs/13-shop.md`.
- No moderation dashboard for feedback; for now it is read in the Vercel Storage browser.
