# Domain and Google Search

The production hostname is `wellesleysimulator.katswint.com`. The homepage, field guide, residence directory, learning-space directory, society-house directory and campus structure checklist each declare a canonical URL on this hostname. The homepage supplies Google with the preferred site name “Wellesley Simulator” through `WebSite` structured data and `og:site_name`. The sitemap lists all six pages. The five guides work without JavaScript and link to the corresponding simulator destinations.

## Current Sites deployment

Sites serves the simulator at its custom hostname over HTTPS. The domain and its certificate are active. Squarespace Domains manages the DNS zone. The table records the DNS values supplied for setup, with names relative to `katswint.com`. [Play Wellesley Simulator](https://wellesleysimulator.katswint.com/) · [Sites address](https://wellesley-campus-simulator.kathryn-swint.chatgpt.site/)

| Type | Host | Value |
| --- | --- | --- |
| CNAME | `wellesleysimulator` | `custom-domains.chatgpt.site.` |
| TXT | `_openai-site-verification.wellesleysimulator` | `openai-site-verification=ciinMkszXrtPtMgRxxa-uIY-B4rTYwb9hI9miMvGwjI` |
| TXT | `_cf-custom-hostname.wellesleysimulator` | `b6983dfd-6ab3-4a0d-bcf1-d37db63b138c` |

To view the records in Squarespace, open **katswint.com → DNS → DNS Settings → Custom records**. The CNAME points the subdomain to Sites. Sites supplies the TXT challenges used for verification.

The static Sites deployment applies the content security and referrer policies embedded in the HTML. Response-header rules in `vercel.json` apply when Vercel serves the build.

## Vercel hosting

The repository includes a `vercel.json` with `npm run build`, the `build/` output directory, response security headers, and immutable caching for content-hashed bundles. Import the repository in Vercel or deploy the checkout from an authenticated Vercel CLI. Select the project root. Add `wellesleysimulator.katswint.com` in the project's Domains settings and use the DNS records returned by Vercel for that project. Only one CNAME target can be active for the hostname. Multiplayer uses a separate Cloudflare deployment target described in [worker/README.md](worker/README.md).

## Search Console

The robots.txt file advertises the sitemap. It includes the homepage, the main field guide, and the four directories for residences, learning spaces, societies and structures. Each directory has a self-referencing canonical URL and standard HTML links to the rooms it covers. [Public sitemap](https://wellesleysimulator.katswint.com/sitemap.xml)

The owner confirmed submitting the sitemap under the verified `katswint.com` Domain property on December 1, 2026. The sitemap keeps the same address as room guides are added. The property’s Sitemaps report shows when Google last read it, and URL Inspection shows whether an individual page has been indexed. Google determines crawl timing and search ranking. [Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Akatswint.com)
