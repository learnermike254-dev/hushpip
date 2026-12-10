# HushPip

Quiet signals. Smarter money. A local-content financial publication built with React, TypeScript, TanStack Start, and Tailwind v4. No CMS, runtime AI, API credentials, third-party service worker, or client-side secrets.

## Development

Install dependencies with `bun install`, start with `bun run dev`, and run tests with `bun run test`. `bun run build` regenerates RSS before building. Published hosting uses TanStack Start routing and SSR; React Router, Helmet, import maps, Tailwind CDN scripts, and SPA rewrite files from the original archive are intentionally not carried over.

## Publication settings

Edit `src/site.config.ts` for the verified public URL, public contact email, social channel URLs, advertising publisher ID, and slot IDs. Empty social channels are not linked, and an empty contact address does not pretend to accept submissions. The current edition uses RSS, not a fake email signup. A real email newsletter provider is not connected.

Set `SITE_URL` to the public HTTPS domain when generating a production RSS feed. Until then, the local preview feed has relative article links. Sitemap installation is deferred until a public domain exists; do not substitute the editor preview URL. Existing `robots.txt` rules are preserved. Do not add date-based sitemap fallbacks. The publisher should request router-derived sitemap installation once the domain is supplied.

Advertising spaces reserve layout and are labeled. No advertising network is loaded in this sample edition. Before enabling ads, review consent and privacy disclosures, replace `public/ads.txt` with your network's approved entry, and integrate the network's script. Resource links are not active commercial affiliate arrangements.

## Append posts from a Python bot

The newswire bot in `bot/` does this automatically on a schedule from Android Termux and also posts each story to Telegram; see `bot/README.md`. Its posts use the `newswire` author and `nw-` ids, and only those are pruned.

`src/data/posts.json` is an array. Each object has:

| Field                | Format                                                     |
| -------------------- | ---------------------------------------------------------- |
| `id`                 | Unique stable string                                       |
| `title`, `slug`      | Title and unique URL-safe slug                             |
| `category`           | Exact name from `categories.json`                          |
| `summary`, `content` | Plain summary and Markdown body                            |
| `author`             | ID from `authors.json`                                     |
| `publishDate`        | Actual ISO publication timestamp                           |
| `imageUrl`           | HTTPS image URL or existing image alias                    |
| `keyTakeaways`       | Exactly three strings                                      |
| `sentiment`          | Optional Bullish, Bearish, or Neutral                      |
| `sourceUrl`          | Verified primary reference URL                             |
| `videoEmbedUrl`      | Optional reviewed YouTube, YouTube-nocookie, or Vimeo HTTPS embed URL; displayed in a sandboxed player |
| `featured`           | Boolean                                                    |
| `readingTime`        | Optional minutes; otherwise calculated at 200 words/minute |

Append safely, preserving existing data and writing atomically:

```python
import json
from pathlib import Path

path = Path('src/data/posts.json')
posts = json.loads(path.read_text())
assert not any(p['slug'] == new_post['slug'] for p in posts)
assert len(new_post['keyTakeaways']) == 3
posts.append(new_post)
temp = path.with_suffix('.tmp')
temp.write_text(json.dumps(posts, ensure_ascii=False, indent=2))
temp.replace(path)
```

After saving, build and publish. `/post/<slug>` resolves automatically and gets article-specific head metadata and NewsArticle structured data; unknown slugs return 404. Categories, header, and footer all read the same JSON list. Local images use aliases mapped in `src/data/images.json` to web-sized files in `public/images/`, so they load on any host (Lovable, Vercel); the newswire bot reads the same map for Telegram photos. The bundled covers are CC0 photos from rawpixel and Wikimedia Commons. External HTTPS images receive social image tags; local relative asset URLs are intentionally not used as absolute social image tags.

## Content and trust

Ten educational sample posts populate all six categories. Sample market numbers in `src/data/markets.json` are not live quotes. Replace them only with properly attributed, timestamped source data. Review sample articles, author identities, dates, publisher legal details, and all policies before commercial launch. Privacy copy reflects the currently enabled visitor analytics, Google Fonts, browser preferences, offline page cache, and external share links.

Pip calculations assume a USD account; USD/JPY takes a conversion rate. Loan calculations use standard fixed-rate monthly amortization and handle zero interest. Both exclude the costs disclosed beside their inputs.

## PWA and deployment

The manifest includes 192px and 512px icons derived from the supplied logo. The app's own service worker caches visited same-origin pages on production hosting for basic offline fallback; full offline asset installation is not promised. Theme preference is browser-local. Telegram invites, when configured, are dismissible for the browser session.

Publish directly with Lovable or use the framework's supported hosting adapter when exporting. A static SPA rewrite on Vercel is not appropriate for this SSR project. To host on Vercel, import the repo with the default build command (`npm run build`) and set the environment variable `NITRO_PRESET=vercel`; the build then emits Vercel's Build Output (an SSR function plus static files). Set `LOVABLE_API_KEY` there too if the explainer tool should work outside Lovable. `.env.example` lists public feed configuration only. The platform manages `.gitignore`; never commit `.env` or copy the archive's environment file into this project.
