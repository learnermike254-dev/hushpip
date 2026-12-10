import { siteConfig } from "@/site.config";
export const pageUrl = (path: string) => `${siteConfig.siteUrl.replace(/\/$/, "")}${path}`;
export function pageHead(title: string, description: string, path: string, image?: string) {
  const fullTitle = `${title} — HushPip`;
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: pageUrl(path) },
      { name: "twitter:card", content: "summary_large_image" },
      ...(image?.startsWith("https://")
        ? [
            { property: "og:image", content: image },
            { name: "twitter:image", content: image },
          ]
        : []),
    ],
    links: [{ rel: "canonical", href: pageUrl(path) }],
  };
}
