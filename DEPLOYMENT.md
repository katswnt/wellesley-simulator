# Domain and Google Search

The production hostname is `wellesleysimulator.katswint.com`. The homepage, field guide, residence directory, learning-space directory, society-house directory and campus structure checklist each declare a canonical URL on this hostname. The homepage supplies Google with the preferred site name “Wellesley Simulator” through `WebSite` structured data and `og:site_name`. The sitemap lists all six pages. The five guides work without JavaScript and link to the corresponding simulator destinations.

## Current deployment

Vercel serves the simulator at its custom hostname over HTTPS, from the `main` branch of this repository. Each push to `main` publishes, and every other branch gets its own preview address. Squarespace Domains manages the DNS zone. The `wellesleysimulator` CNAME record points to the target shown for this project under **Settings → Domains** in Vercel. Only one CNAME target can be active for the hostname. [Play Wellesley Simulator](https://wellesleysimulator.katswint.com/)

The repository's `vercel.json` sets `npm run check` as the build command, the `build/` output directory, response security headers, and immutable caching for content-hashed bundles. The site is static apart from one Vercel Function, `api/bug-report.js`, which stores bug reports in a private Vercel Blob store. There is no database or account system. [Bug reports: setup and private review](BUG-REPORTS.md)

The site moved from Sites to Vercel on December 2, 2026. The two TXT records created for Sites, `_openai-site-verification.wellesleysimulator` and `_cf-custom-hostname.wellesleysimulator`, are no longer used and can be deleted.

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
