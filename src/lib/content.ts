import postData from "@/data/posts.json";
import categories from "@/data/categories.json";
import authors from "@/data/authors.json";
import imageMap from "@/data/images.json";
export { categories, authors };
export type Sentiment = "Bullish" | "Bearish" | "Neutral";
export interface Post {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  author: string;
  publishDate: string;
  imageUrl: string;
  keyTakeaways: string[];
  sentiment?: Sentiment;
  sourceUrl: string;
  videoEmbedUrl?: string;
  featured: boolean;
  readingTime?: number;
}
export const posts: Post[] = [...(postData as Post[])].sort((a, b) =>
  b.publishDate.localeCompare(a.publishDate),
);
export const images: Record<string, string> = imageMap;
export const postImage = (p: Post) => images[p.imageUrl] ?? p.imageUrl;
export const readingTime = (p: Post) =>
  p.readingTime ?? Math.max(1, Math.ceil(p.content.split(/\s+/).length / 200));
export const categoryFor = (p: Post) => categories.find((c) => c.name === p.category);
export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
export const filterPosts = (category: string, sentiment: string, query = "") =>
  posts.filter(
    (p) =>
      (category === "all" || categoryFor(p)?.slug === category) &&
      (sentiment === "all" || p.sentiment === sentiment) &&
      `${p.title} ${p.summary} ${p.category}`.toLowerCase().includes(query.toLowerCase()),
  );
export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
