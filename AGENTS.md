## Application architecture

- Do not commit credentials; server secrets (e.g. `AI_API_KEY`) live in Vercel environment variables and stay out of browser code.
- Keep TanStack Start file routing and per-route head metadata; do not add React Router, Helmet, or hosting rewrite files, because hosting and SSR already own routing.
- Read editorial content from local JSON and resolve known slugs only; this lets a publishing bot append posts without runtime AI or a CMS.
- Centralize publication settings in src/site.config.ts and render unconfigured channels without fake submissions or invented contact details.
- Keep financial calculation logic in a pure browser-safe module with numeric tests so estimates stay consistent across the UI.
- Generate RSS from local posts before builds; defer sitemap installation until an authoritative public base URL is supplied, and never use build timestamps for lastmod.
