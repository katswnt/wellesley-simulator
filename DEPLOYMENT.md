# Domain and Google Search

The production hostname is `wellesleysimulator.katswint.com`. The homepage, field guide, residence directory, learning-space directory, society-house directory and campus structure checklist each declare a canonical URL on this hostname. The homepage supplies Google with the preferred site name “Wellesley Simulator” through `WebSite` structured data and `og:site_name`. The sitemap lists all six pages. The five guides work without JavaScript and link to the corresponding simulator destinations.

## Current deployment

Vercel serves the simulator at its custom hostname over HTTPS, from the `main` branch of this repository. Each push to `main` publishes, and every other branch gets its own preview address. Squarespace Domains manages the DNS zone. The `wellesleysimulator` CNAME record points to the target shown for this project under **Settings → Domains** in Vercel. Only one CNAME target can be active for the hostname. [Play Wellesley Simulator](https://wellesleysimulator.katswint.com/)

The repository's `vercel.json` sets `npm run build`, the `build/` output directory, response security headers, and immutable caching for content-hashed bundles. Multiplayer uses a separate Cloudflare deployment target described in [worker/README.md](worker/README.md).

The site moved from Sites to Vercel on December 2, 2026. The two TXT records created for Sites, `_openai-site-verification.wellesleysimulator` and `_cf-custom-hostname.wellesleysimulator`, are no longer used and can be deleted.

## Search Console

The robots.txt file advertises the sitemap. It includes the homepage, the main field guide, and the four directories for residences, learning spaces, societies and structures. Each directory has a self-referencing canonical URL and standard HTML links to the rooms it covers. [Public sitemap](https://wellesleysimulator.katswint.com/sitemap.xml)

The owner confirmed submitting the sitemap under the verified `katswint.com` Domain property on December 1, 2026. The sitemap keeps the same address as room guides are added. The property’s Sitemaps report shows when Google last read it, and URL Inspection shows whether an individual page has been indexed. Google determines crawl timing and search ranking. [Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Akatswint.com)
