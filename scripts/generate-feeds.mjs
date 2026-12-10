import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const posts = JSON.parse(readFileSync(new URL("../src/data/posts.json", import.meta.url), "utf8"));
const config = readFileSync(new URL("../src/site.config.ts", import.meta.url), "utf8");
const base = (
  process.env.SITE_URL ||
  config.match(/siteUrl:\s*['"]([^'"]*)['"]/)?.[1] ||
  ""
).replace(/\/$/, "");
if (base && !/^https:\/\//.test(base)) throw new Error("SITE_URL must be a public HTTPS URL");
const esc = (s) =>
  String(s).replace(
    /[<>&"']/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c],
  );
mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
const entries = posts
  .map(
    (p) =>
      `<item><title>${esc(p.title)}</title><link>${esc(`${base}/post/${p.slug}`)}</link><guid isPermaLink="false">hushpip:${esc(p.id)}</guid><description>${esc(p.summary)}</description><pubDate>${new Date(p.publishDate).toUTCString()}</pubDate><category>${esc(p.category)}</category></item>`,
  )
  .join("\n");
writeFileSync(
  new URL("../public/rss.xml", import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>HushPip — Quiet signals. Smarter money.</title><link>${esc(base || "/")}</link><description>Independent educational perspectives on markets and everyday money.</description><language>en</language>${entries}</channel></rss>`,
);
if (!base)
  console.info(
    "Public site URL not configured: RSS links are relative until SITE_URL is supplied. Sitemap installation awaits the public domain.",
  );
