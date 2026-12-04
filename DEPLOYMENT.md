# Domain and Google Search

The production hostname is `wellesleysimulator.katswint.com`. The homepage, field guide, residence directory, learning-space directory, society-house directory and campus structure checklist each declare a canonical URL on this hostname. The homepage supplies Google with the preferred site name “Wellesley Simulator” through `WebSite` structured data and `og:site_name`. The sitemap lists all six pages. The five guides work without JavaScript and link to the corresponding simulator destinations.

## Current deployment

Vercel serves the simulator at its custom hostname over HTTPS, from the `main` branch of this repository. Each push to `main` publishes. Other branches are not built unless their name starts with `preview/` ([Which branches Vercel builds](#which-branches-vercel-builds)). Squarespace Domains manages the DNS zone. The `wellesleysimulator` CNAME record points to the target shown for this project under **Settings → Domains** in Vercel. Only one CNAME target can be active for the hostname. [Play Wellesley Simulator](https://wellesleysimulator.katswint.com/)

The repository's `vercel.json` sets `npm run check` as the build command, the `build/` output directory, response security headers, and immutable caching for content-hashed bundles. The site is static apart from two Vercel Functions. `api/bug-report.js` stores bug reports in a private Vercel Blob store ([Bug reports: setup and private review](BUG-REPORTS.md)). `api/visitors.js` keeps the [live visitor count](#live-visitor-count) in a small Redis database. There is no account system.

The site moved from Sites to Vercel on December 2, 2026. The two TXT records created for Sites, `_openai-site-verification.wellesleysimulator` and `_cf-custom-hostname.wellesleysimulator`, are no longer used and can be deleted.

## Live visitor count

The title card and the map card show how many people have the simulator open and in view: “12 on campus now”, or “Just you on campus”.

- **How it counts.** Each visible tab makes a random id when the page loads and posts it to `api/visitors.js` once a minute. The Function keeps the ids in one Redis sorted set, scored by the time each was last heard from, drops any that have been quiet for two and a half minutes, and answers with the size of the set. A tab that is hidden or closed says so and leaves the count at once.
- **What is stored.** The random id and a time, and nothing else. The id lives only in the page's memory: it is not a cookie, is not kept between visits, and a reload makes a new one. The Function reads no address, user agent or header into the record. Platform request logs are Vercel's and are outside this feature.
- **Where.** An Upstash Redis database on the free plan, `wellesley-simulator-visitors`, in US East, installed from the Vercel Marketplace and connected to this project. Vercel supplies `KV_REST_API_URL` and `KV_REST_API_TOKEN` to the Function; neither is in the repository. Production and preview deployments count separately, under `visitors:production` and `visitors:preview`.
- **When it fails.** If the database is unreachable, or the free plan's allowance is used up, the Function answers 503 and both labels stay empty. Nothing else on the site depends on it. After three failed tries in a row a tab stops asking until it is reloaded.
- **What it cannot stop.** The count is as honest as its visitors. Anybody who writes a script to post made-up ids can raise the number until those ids expire. There is no rate limit yet.

To make the database again from nothing, with the project linked:

```sh
vercel install upstash/upstash-kv --name wellesley-simulator-visitors --billing-plan free --meta primaryRegion=iad1
```

The local preview server has no Functions, so the count never appears on `localhost`. The tests in [visitor-count.test.mjs](tests/visitor-count.test.mjs) cover the Function and the page against a stand-in for Redis.

## Other visitors

Other people walking the campus at the same moment appear as explorers in their own outfits, on foot, on the bicycle or swimming. The room is `wss://campus-visitors.katswint.workers.dev/room`, set in `dist/visitors-config.js`. With that address empty the feature is off: the Menu control is hidden and no request is made. A page served over plain http, such as the local preview, does not join a `wss://` room either, since the room would refuse it.

- **Where.** A Cloudflare Worker named `campus-visitors` on the free plan, in [visitors-worker/](visitors-worker/), with one SQLite-backed Durable Object that is the single room for the whole campus. It is not part of the Vercel build: `tools/build.mjs` bundles only `dist/`.
- **What is sent.** Only while the page is in the campus and someone else is there: fourteen numbers per update. Position, height, heading and speed, whether the explorer is on foot, riding, swimming or away (indoors, on the title screen or the atlas), the seven outfit colours, and one number for build, clothes, hair style and backpack. A visitor alone sends nothing. With company, a visitor sends twice a second while moving, one last state on stopping, and nothing while standing still. The room gives each connection a random six-letter id, relays each state to the others and tells everyone how many are connected, at most once a second. A page that understands names and waves joins at `…/room?v=2`; the room greets it with the names of those already there and sends name and wave messages only to such pages, so a page from before them is greeted and served exactly as before. A wave is one message carrying nothing, relayed only to the others, at most one every two seconds; a quicker one is dropped. A name, if the visitor chose one, is sent once a connection has company and again only when it changes, at most once every ten seconds.
- **What is not sent or kept.** No chat and no other text than the optional name, which is up to 16 letters, numbers, spaces, apostrophes, hyphens or full stops, no links, handles or email addresses, at most four digits, and no slur or strong profanity by the obscenity word list (vendored in `dist/vendor/`, with a few extra words and a measured whitelist of real names), checked by the same rules ([visitor-names.js](dist/visitor-names.js)) on the page and in the room; a name the room refuses leaves that visitor unnamed. The page fetches the word list, about 14 KB compressed, only once a name is in play: its own, with somebody there to see it, another visitor's, or the name field in use. The name is kept in the visitor's own browser. The room stores nothing about a visitor: each connection's last state and name live in memory on that connection and go when it closes. The only thing written to storage is the day's message count. The Worker writes no logs, and `observability` is off in its config. Unlike the old peer-to-peer prototype, visitors never connect to each other, so nobody's network address reaches anyone else.
- **Rules the room enforces.** An upgrade is accepted only from this site's production origin, this project's Vercel previews, or, for a Worker running under `wrangler dev`, `localhost`; anything else gets a 403 or 404. An Origin header can be forged outside a browser, so the other rules are what count: a message must be fourteen finite numbers under 200 bytes, positions are clamped to the map, a connection may send a burst of six and then three a second, and one that breaks a rule is closed. The room holds 60 at once and turns the 61st away.
- **Free plan limits, and how the room stays under them.** The free plan allows 100,000 Durable Object requests a day, reset at 00:00 UTC; every connection and every incoming message is one. The room counts them and holds 5,000 back, so its own budget is 95,000. It tells pages the pace: two updates a second, one a second once a quarter of the budget is left, one every two seconds in the last twentieth, and stop at the budget, when pages disconnect and come back after midnight UTC. The count is kept in memory and written to storage every 200 messages and when a connection closes, well under the 100,000 rows a day the free plan allows. The sockets use the Hibernation API, so the room is asleep, and uses no duration, whenever nobody is moving. Two people walking for ten minutes cost about 2,400 requests. Names, waves and the count add little: the count needs no incoming message, and on a busy day of 150 page loads, half of them named and each waving ten times, names and waves add about 1,600 requests, and with an hour of walking the whole day comes to about 8,900 of the 95,000.
- **When it fails.** A refused, dropped or stopped connection makes the others fade, and the walk carries on. The page tries again after 30 seconds, then doubles the wait up to 30 minutes; a full room waits 10 minutes. The Menu says which: connected, trying again…, full, trying later, or today’s limit reached. A visitor can turn **Other visitors** off in the Menu, which closes the connection, and can hide names with **Show names**; the choices are kept in the browser like the other Menu choices. The page connects from the title screen, so the count shows there; while connected, the count line shows the room’s count, otherwise the heartbeat count above, and it keeps the last number while switching between them.

To run it locally, with no account:

```sh
cd visitors-worker && npm install && npx wrangler dev --port 8787
```

Then set `visitorsAddress` to `ws://127.0.0.1:8787/room` and add `ws://127.0.0.1:8787` to `connect-src` in `dist/index.html` for the session, and do not commit either. The tests in [visitors.test.mjs](tests/visitors.test.mjs) cover the message format, the room, the pace and the page against stand-ins, with no network.

To deploy, with a Workers-only API token in `CLOUDFLARE_API_TOKEN`:

```sh
cd visitors-worker && npx wrangler deploy
```

The account's `workers.dev` subdomain is `katswint`. A new account needs one first; its name is public, so the owner chooses it. Then set `visitorsAddress` to `wss://campus-visitors.<subdomain>.workers.dev/room`, and add `wss://campus-visitors.<subdomain>.workers.dev` to `connect-src` in both `vercel.json` and `dist/index.html`. The test checks the two policies list exactly the configured room and nothing else new.

## Before every deploy

Two checks stand between a change and the public site.

1. **Vercel's build command is `npm run check`.** It runs the unit tests, the production build and `node tools/check-release.mjs`, in that order. If any of them fails, the build fails, nothing is published and the previous deployment stays live.
2. **The boot check runs in GitHub Actions** on every pull request and every push to `main` ([check.yml](.github/workflows/check.yml)). After the same three steps it installs Playwright's Chromium and runs `node tools/boot-check.mjs`. That script serves `build/` under the response headers in `vercel.json` and opens it in headless Chromium with software WebGL. On a 1366 × 768 desktop, a 390 × 844 touch phone and the same phone with WebGL refused, it loads the first screen, enters the campus at Galen Stone Tower through `?visit=galen-stone-tower`, takes a few steps and waits three seconds. A script error, console error, failed request, request to another origin, or a campus view that is not drawn fails the run.

The Vercel build installs no browser, so the boot check reports on the pull request and does not hold back a deploy on its own. Merge through a pull request and wait for **Check** to pass. A push straight to `main` publishes while the check is still running. Whether **Check** is a required status check for `main` under **Settings → Branches** in GitHub is to be confirmed by the owner.

To run both locally before pushing, with Playwright and Chromium installed as the [browser checks](tests/browser/README.md) describe:

```sh
npm run check
node tools/boot-check.mjs
```

Pass a URL to check a copy that is already being served instead of `build/`: `node tools/boot-check.mjs http://127.0.0.1:3000/`.

## Which branches Vercel builds

The free plan allows about 100 deployments a day, counting production and previews together. On December 2, 2026 the project made 166 in 24 hours: 54 from merges to `main` and 106 automatic previews across 37 branches. Vercel then refused new deployments, and merged work waited to go live.

`git.deploymentEnabled` in `vercel.json` now limits automatic builds:

- **`main`** is built on every push. That is the public site.
- **A branch named `preview/…`** gets a preview address on every push. Use it when a change needs to be seen on Vercel before it merges, for example `preview/visitor-count`.
- **Every other branch** is not built. Its pull request still runs the tests, the build and the boot check in GitHub Actions.

For a single preview of any branch without renaming it, run `vercel deploy` from its checkout. That counts as one deployment.

Vercel reads this setting from the branch being pushed. A branch cut before the setting existed keeps getting previews until it takes in `main`.

Merges to `main` still count, one each. On a day with dozens of merges they can reach the limit on their own.

## Rollback

Either route restores the previous version. The first is faster.

- **In Vercel:** open the project’s **Deployments**, find the last good production deployment, and choose **Promote to Production** from its menu. The hostname then serves that earlier build again. Then fix `main`, since the next push publishes whatever is there.
- **In git:** revert the commit on `main` and push. Vercel builds and publishes the revert like any other push.

```sh
git revert <commit>
git push origin main
```

## Search Console

The robots.txt file advertises the sitemap. It includes the homepage, the main field guide, and the four directories for residences, learning spaces, societies and structures. Each directory has a self-referencing canonical URL and standard HTML links to the rooms it covers. [Public sitemap](https://wellesleysimulator.katswint.com/sitemap.xml)

The owner confirmed submitting the sitemap under the verified `katswint.com` Domain property on December 1, 2026. The sitemap keeps the same address as room guides are added. The property’s Sitemaps report shows when Google last read it, and URL Inspection shows whether an individual page has been indexed. Google determines crawl timing and search ranking. [Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Akatswint.com)
