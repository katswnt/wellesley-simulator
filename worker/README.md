# Wellesley multiplayer server

This optional Cloudflare Workers target serves the game and its multiplayer API on the same origin. Two SQLite-backed Durable Objects handle rooms, one-time sign-in codes, and place notes. Guests can meet in the same world and play tag. Verified college accounts can chat and leave notes. The Worker marks the game page when both `ROOMS` and `CAMPUS` expose the Durable Object namespace methods used by the game. The client checks `/api/mp/status` before opening the account panel or enabling online play. The check opens no Durable Object. An unavailable binding returns HTTP 503 with `{"ok":false}`. On static hosting the page has no marker and makes no multiplayer requests.

## Run locally

From the project root, using Node 22 or newer:

```sh
npm --prefix worker ci
npm --prefix worker run dev -- --var DEV_AUTH:1
```

Open http://127.0.0.1:8787 in two browser windows, enter campus, and enable online mode. The loopback development option returns a six-digit code in the sign-in response. Run the protocol integration checks in a second terminal:

```sh
npm --prefix worker test
```

## Host on Cloudflare

The supplied `wrangler.jsonc` serves the optimized `build/` directory, including its security headers and cache policy for content-hashed JavaScript. It defines the room and campus bindings, SQLite migrations, asset binding, and four rate limits. From the project root, run `npm ci` and `npm --prefix worker ci`. Choose the Worker name and rate-limit namespace IDs for your own Cloudflare account. With that account configured, `npm --prefix worker run deploy` builds a fresh client before deployment.

For a local production-asset check, run `npm run build` and `npm --prefix worker run dev:production`. In a second terminal run `npm --prefix worker run test:front`. The check follows the shipped public sitemap, checks the preferred canonical hostname and cache headers, validates a direct room link and requests the same-origin multiplayer status. The ordinary `dev` command serves editable `dist/` source files. The browser availability test compares a static site and a guest-only Worker. With Playwright installed and both origins running, use `node tests/browser/online-availability.mjs <static-origin> <worker-origin>` from the project root.

For college sign-in, set a random 32-byte or longer `SESSION_SECRET` with Wrangler's secret management. Configure a verified sender you control in `MAIL_FROM` and add a `RESEND_API_KEY` secret or an `EMAIL` Cloudflare Email Service binding. Both a signing key and mail configuration are required to enable email codes. Codes expire after 10 minutes and sign-in accepts the exact `wellesley.edu` domain.

Optional Google sign-in uses the `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` secrets. Register the Worker origin plus `/api/auth/google/callback` as the authorized redirect URI. This flow also checks the verified email's domain. Neither sign-in method is required for guest presence.

Wellesley Google Workspace delivers addresses with a plus suffix to the same mailbox. Email-code and Google sign-in both use the canonical lowercase campus address, with its plus suffix removed. Periods in campus usernames are preserved. Codes, moderation identifiers, bans, and posting limits use that shared identity.

Each sign-in has its own random session identifier. Signing out revokes that session on the server and disconnects its open tabs in every joined room, including idle rooms. A separate sign-in on another browser stays active. To deliver sign-out reliably, the server records the random session identifier, multiplayer shard names such as `campus-2`, and the session expiry. Expired entries are pruned on session activity. This version asks users with older session cookies to sign in again. Existing notes and circuit scores retain their stored data; prior notes created under an alias retain their prior keyed author identifier and expire under the normal note policy.

The school's alumnae account instructions use the same email domain as student accounts. [Wellesley Login](https://www.wellesley.edu/about-us/offices-departments/alumnae/wellesley-login)

## Data and moderation

Online mode shares the avatar’s simulated position and a numbered room alias with other players. The room retains up to 30 recent campus chat messages in memory for new arrivals. Nearby speech streams to players within 150 meters, including partial messages while typing. The application does not write chat messages to its database or console logs.

Public notes show their text and in-game location for up to 14 days. Each has a private, keyed author identifier for removal and reports. Three distinct reports hide a note. Configure `BANNED` with comma-separated account email addresses or keyed account identifiers to restrict accounts. Guest leaderboard entries are self-reported times.

The mail provider receives the recipient address and verification code for delivery. The application stores keyed digests for code verification and keeps the signed-in address in an HttpOnly session cookie. Google sign-in requires Google to confirm the managed `wellesley.edu` domain and verified college email. Provider and hosting logs are administered separately.

## Source

The room protocol and server are adapted from [Matthew Yu's Stanford Simulator](https://github.com/matthewyuart/stanford-simulator). The protocol summary is at the top of `index.js`.
