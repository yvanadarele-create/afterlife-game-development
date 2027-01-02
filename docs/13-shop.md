# 13 — The shop: premium and paid outfits

Status: **built and tested against a stand-in for Paystack. It takes no money yet.** It opens by itself once both are true:

1. `PRICES_APPROVED` is `true` in `apps/web-prototype/api/_lib/catalog.js` (YVANA has chosen the prices).
2. A live Paystack key is set in Vercel. With a test key the live site stays closed; only previews open, as a test shop.

Until then players see "Opening soon", can look at the outfits on their own character, and see no prices.

## What is sold

| Item | What the player gets |
|---|---|
| Premium, 30 days | Every shop outfit while it lasts, a gold name and a crown. It never renews by itself: most players in Côte d'Ivoire pay with mobile money, and nobody is charged by surprise. Paying again adds 30 days |
| Hero of Aurelia, Gold of Canaan, Nebula Runner, Midnight Gold | One outfit each, kept for ever |

Everything is cosmetic. Aur, strength, skills and story are never sold. Outfits that could be earned before stay earnable.

## How a payment works

1. The browser has a random **player code** (`afterlife.player.v1`), sent only in the `x-player-key` header. The server stores only its hash. There are no accounts.
2. `POST /api/shop` writes an order, asks Paystack for a payment page and sends the player there. Card and phone numbers never reach the game. The email goes to Paystack for the receipt and is not stored here.
3. The player returns to `/?shop=back&reference=…` and the game asks `PUT /api/shop` to check. Paystack also calls `POST /api/paystack`, which covers players who closed the page.
4. Both ways end in `settle()`: it asks Paystack itself, and only a successful payment of the exact amount, currency and mode is recorded. The same payment can never count twice.
5. A full refund made in the Paystack dashboard takes the item back. A partial refund changes nothing.

Records live in the private Blob store: `shop/orders/` and `shop/players/<player id>/`. Previews and the live game share that store, so payments made with test cards are marked and never count in the live game.

Other server code can ask what a player has with `playerId(request)` (`_lib/player.js`) and `entitlementsFor(store, id)` (`_lib/entitlements.js`).

**Purchases on another device:** the shop shows the player code, and it also travels inside the cloud save of somebody who paid. Someone who loses both loses their purchases, unless you find the payment by its reference in Paystack.

## Setting it up

In Vercel → project `afterlife-game` → Settings → Environment Variables, for **Production**, type **Sensitive**:

| Name | Value | Where it comes from |
|---|---|---|
| `PAYSTACK_SECRET_KEY` | `sk_live_…` | Paystack dashboard → Developers |
| `PAYSTACK_WEBHOOK_SECRET` | `whsec_…` (live) | Paystack dashboard → Developers → API configuration |

In Paystack, set the live webhook URL to `https://afterlife-game-one.vercel.app/api/paystack`. Then redeploy, because Vercel reads new values only on a new deployment. `GET /api/shop` answers `"state":"open"` when it works.

Vercel's [terms](https://vercel.com/terms) allow the free Hobby plan for personal or non-commercial use only, so the team needs the Pro plan before the shop opens.

## Changing prices or adding an outfit

- Prices: `api/_lib/catalog.js`, in whole FCFA.
- Outfit: add it to `OUTFITS` (with `paid:1`) and `GAR` in `js/world.js`, to `PAID` in `js/shop.js`, to `PAID_OUTFITS` in `catalog.js`, and its name, category and description to both locale files. `cape` and `metal` in `GAR` are optional.

## Tests

`npm test` covers the server (`tests/shop.test.js`). Browser test:

```
PAYSTACK_SECRET_KEY=sk_test_local node --import ./tools/e2e/fake-paystack.mjs tools/dev-server.mjs 8790 &
node tools/e2e/shop.cjs en
```
