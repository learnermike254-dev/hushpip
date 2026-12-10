import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock, Send, Mail, Rss, Calculator, Wallet, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoryFor, postImage, readingTime, authors, type Post } from "@/lib/content";
import { siteConfig } from "@/site.config";
export function CategoryTag({ post }: { post: Post }) {
  return (
    <span className={`tag category-${categoryFor(post)?.slug ?? "crypto"}`}>{post.category}</span>
  );
}
export function SentimentBadge({ sentiment }: { sentiment?: string | undefined }) {
  return sentiment ? (
    <span className={`sentiment ${sentiment.toLowerCase()}`}>
      {sentiment === "Bullish" ? "↗ " : sentiment === "Bearish" ? "↘ " : "• "}
      {sentiment}
    </span>
  ) : null;
}
export function StoryMeta({ post, featured = false }: { post: Post; featured?: boolean }) {
  const author = authors.find((a) => a.id === post.author);
  return (
    <div className="story-meta">
      <span className="author-avatar">{author?.initials ?? "HP"}</span>
      <span>{author?.name ?? post.author}</span>
      <span>·</span>
      <span className="inline-flex items-center gap-1">
        <Clock size={11} />
        {readingTime(post)} min read
      </span>
      {featured && (
        <span className="feature-link">
          Read story <ArrowUpRight size={15} />
        </span>
      )}
    </div>
  );
}
export function ArticleCard({ post }: { post: Post }) {
  return (
    <Link to="/post/$slug" params={{ slug: post.slug }} className="article-card">
      <div className="overflow-hidden">
        <img className="article-image" src={postImage(post)} alt={post.title} loading="lazy" />
      </div>
      <div className="article-body">
        <div className="flex items-center justify-between gap-2">
          <CategoryTag post={post} />
          <SentimentBadge sentiment={post.sentiment} />
        </div>
        <h3>{post.title}</h3>
        <p>{post.summary}</p>
        <StoryMeta post={post} />
      </div>
    </Link>
  );
}
export function Newsletter() {
  return (
    <section className="newsletter" id="newsletter">
      <Mail size={22} />
      <span className="tag ml-3 text-primary">THE QUIET BRIEF</span>
      <h3>
        Less noise.
        <br />
        More perspective.
      </h3>
      <p>
        A considered take on markets, money, and what matters next. Get every new story the moment
        it publishes, straight into your Telegram feed.
      </p>
      <Button asChild className="w-full mt-5">
        <a
          href={siteConfig.socials.telegram || "/rss.xml"}
          target={siteConfig.socials.telegram ? "_blank" : undefined}
          rel={siteConfig.socials.telegram ? "noopener noreferrer" : undefined}
        >
          <Send size={15} /> Subscribe on Telegram <ArrowRight size={15} />
        </a>
      </Button>
      <Button asChild variant="outline" className="w-full mt-3">
        <a href="/rss.xml">
          <Rss size={14} /> Read the feed in your reader
        </a>
      </Button>
      <small>Independent perspective. No hype. No financial advice.</small>
    </section>
  );
}
export function ToolLinks() {
  return (
    <section className="tool-links">
      <h3 className="text-sm font-display font-medium">A little clarity, calculated.</h3>
      <Link to="/tools/pip-calculator" className="tool-link">
        <Calculator />
        <div>
          <strong>Pip & Position Calculator</strong>
          <p>Know your risk before the trade.</p>
        </div>
        <ArrowUpRight className="ml-auto" />
      </Link>
      <Link to="/tools/loan-calculator" className="tool-link">
        <Wallet />
        <div>
          <strong>Loan & Mortgage Calculator</strong>
          <p>See the full picture of your payments.</p>
        </div>
        <ArrowUpRight className="ml-auto" />
      </Link>
      <Link to="/tools/explainer" className="tool-link">
        <Sparkles />
        <div>
          <strong>Plain-Language Explainer</strong>
          <p>Paste an article, get the key takeaways.</p>
        </div>
        <ArrowUpRight className="ml-auto" />
      </Link>
    </section>
  );
}
export function AdSlot({ slot = "home" }: { slot?: "home" | "article" }) {
  return (
    <aside className="ad-slot" aria-label="Advertisement">
      {siteConfig.adsenseClientId && siteConfig.adSlots[slot] ? (
        <ins
          className="adsbygoogle"
          data-ad-client={siteConfig.adsenseClientId}
          data-ad-slot={siteConfig.adSlots[slot]}
          data-ad-format="auto"
        />
      ) : (
        <span>Advertisement</span>
      )}
    </aside>
  );
}
