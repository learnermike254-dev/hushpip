import { describe, expect, it } from "vitest";
import { z } from "zod";

import postData from "@/data/posts.json";
import categories from "@/data/categories.json";
import authors from "@/data/authors.json";

// The newswire bot commits straight to posts.json, so this guards every
// automated append against shapes the article pages cannot render.
const imageAliases = [
  "bitcoin-market.png",
  "city.jpg",
  "server.jpg",
  "trading.jpg",
  "hushpip-logo.png",
];
const post = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.enum(categories.map((c) => c.name) as [string, ...string[]]),
  summary: z.string().min(1),
  content: z.string().min(1),
  author: z.enum(authors.map((a) => a.id) as [string, ...string[]]),
  publishDate: z.iso.datetime(),
  imageUrl: z.union([z.url({ protocol: /^https$/ }), z.enum(imageAliases)]),
  keyTakeaways: z.array(z.string().min(1)).length(3),
  sentiment: z.enum(["Bullish", "Bearish", "Neutral"]).optional(),
  sourceUrl: z.url({ protocol: /^https?$/ }),
  videoEmbedUrl: z.string().optional(),
  featured: z.boolean(),
  readingTime: z.number().positive().optional(),
});

describe("posts.json", () => {
  it("contains only posts the site can render", () => {
    for (const p of postData) {
      const result = post.safeParse(p);
      expect(result.success, `${p.id}: ${result.error?.message}`).toBe(true);
    }
  });

  it("uses unique ids and slugs", () => {
    expect(new Set(postData.map((p) => p.id)).size).toBe(postData.length);
    expect(new Set(postData.map((p) => p.slug)).size).toBe(postData.length);
  });

  it("credits newswire briefs to the newswire author", () => {
    expect(authors.some((a) => a.id === "newswire")).toBe(true);
    for (const p of postData.filter((p) => p.id.startsWith("nw-")))
      expect(p.author).toBe("newswire");
  });
});
