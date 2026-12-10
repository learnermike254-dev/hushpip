import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Radio,
  TrendingUp,
  Globe,
  Play,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { posts, categories, authors, postImage, filterPosts, categoryFor } from "@/lib/content";
import { pageHead } from "@/lib/seo";
import {
  ArticleCard,
  CategoryTag,
  SentimentBadge,
  StoryMeta,
  Newsletter,
  ToolLinks,
  AdSlot,
} from "@/components/editorial";
import markets from "@/data/markets.json";
import affiliates from "@/data/affiliates.json";
export const Route = createFileRoute("/")({
  component: Home,
  head: () =>
    pageHead(
      "Quiet signals. Smarter money.",
      "Independent perspectives on forex, crypto, Pi Network, mining, investing, and everyday money. Explore HushPip’s quiet market intelligence.",
      "/",
    ),
});
function Home() {
  const [category, setCategory] = useState("all"),
    [sentiment, setSentiment] = useState("all");
  const featured = posts.find((p) => p.featured) ?? posts[0];
  if (!featured) return <div className="empty-state">The next edition is on its way.</div>;
  const latest = posts.filter((p) => p.id !== featured.id).slice(0, 4),
    filtered = filterPosts(category, sentiment);
  return (
    <>
      <div className="container">
        <div className="breaking">
          <span className="breaking-label">
            <Radio size={12} /> THE WIRE
          </span>
          <div className="ticker">
            {posts.slice(0, 5).map((p) => (
              <Link key={p.id} to="/post/$slug" params={{ slug: p.slug }}>
                <i>•</i>
                {p.title}
              </Link>
            ))}
          </div>
          <span className="sr-only">Latest headlines</span>
        </div>
        <div className="market-bar" aria-label="Illustrative market snapshots">
          {markets.map((m) => (
            <div className="market" key={m.symbol}>
              <div className="market-top">
                <span className="market-symbol">{m.symbol}</span>
                <span
                  className={`font-mono text-[9px] ${m.positive ? "text-positive" : "text-negative"}`}
                >
                  {m.change}
                </span>
              </div>
              <div className="market-bottom">
                <span className="market-price">{m.price}</span>
                <svg
                  className={`spark ${m.positive ? "text-positive" : "text-negative"}`}
                  viewBox="0 0 70 30"
                  aria-hidden="true"
                >
                  <polyline
                    points={m.points.map((v, i) => `${i * 6},${30 - v}`).join(" ")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            </div>
          ))}
        </div>
        <div className="home-heading">
          <div>
            <h1>
              Quiet signals. <span className="text-primary">Smarter money.</span>
            </h1>
            <p>Your daily perspective on markets. Minus the noise.</p>
          </div>
          <div className="edition">
            <span className="pip" /> TUESDAY, NOV 24 <span className="text-border">/</span> SAMPLE
            EDITION
          </div>
        </div>
        <section className="intelligence-grid fade-up" aria-label="Featured intelligence">
          <Link className="feature-story" to="/post/$slug" params={{ slug: featured.slug }}>
            <img
              src={postImage(featured)}
              alt="Gold Bitcoin coin in front of a financial trading screen"
            />
            <span className="feature-kicker">
              <span className="pip" /> THE BIG PICTURE
            </span>
            <div className="feature-content">
              <div className="flex gap-3 items-center">
                <CategoryTag post={featured} />
                <SentimentBadge sentiment={featured.sentiment} />
              </div>
              <h2>{featured.title}</h2>
              <p>{featured.summary}</p>
              <StoryMeta post={featured} featured />
            </div>
          </Link>
          <aside className="wire">
            <div className="wire-head">
              <h2>Latest Wire</h2>
              <span className="wire-live">
                <span className="pip" /> THE SIGNAL
              </span>
            </div>
            {latest.map((p) => (
              <Link className="wire-item" to="/post/$slug" params={{ slug: p.slug }} key={p.id}>
                <div className="flex justify-between items-center">
                  <CategoryTag post={p} />
                  <ArrowUpRight size={12} className="text-muted-foreground" />
                </div>
                <h3>{p.title}</h3>
                <span className="wire-date">
                  {new Date(p.publishDate)
                    .toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })
                    .toUpperCase()}{" "}
                  ·{" "}
                  {(authors.find((a) => a.id === p.author)?.name ?? p.author)
                    .replace(/^HushPip /, "")
                    .toUpperCase()}
                </span>
              </Link>
            ))}
            <a
              className="text-primary text-[10px] inline-flex items-center gap-2 mt-auto pt-3"
              href="#latest"
            >
              All stories <ArrowRight size={12} />
            </a>
          </aside>
        </section>
        <section aria-labelledby="pulse-title">
          <div className="section-head">
            <h2 className="section-title" id="pulse-title">
              <AudioLines /> Today’s Pulse
            </h2>
            <span className="section-note">The stories shaping the conversation</span>
          </div>
          <div className="pulse-grid">
            {[posts[1], posts[2], posts[3], posts[4]]
              .filter((p) => p !== undefined)
              .map((p, i) => (
                <Link key={p.id} className="pulse-card" to="/post/$slug" params={{ slug: p.slug }}>
                  <div className="flex items-center justify-between">
                    <CategoryTag post={p} />
                    <span className="text-muted-foreground font-mono text-[10px]">0{i + 1}</span>
                  </div>
                  <h3>{p.title}</h3>
                  <div className="pulse-bottom">
                    <span>
                      {p.sentiment === "Bullish" ? "↗ Positive outlook" : "A closer look"}
                    </span>
                    <ArrowUpRight size={12} />
                  </div>
                </Link>
              ))}
          </div>
        </section>
        <div className="content-layout" id="latest">
          <section>
            <div className="section-head">
              <h2 className="section-title">The Latest Intelligence</h2>
              <label className="section-note flex items-center gap-2">
                <span className="sr-only">Filter by sentiment</span>
                <select
                  aria-label="Filter by sentiment"
                  className="bg-background text-muted-foreground text-[10px] outline-none"
                  value={sentiment}
                  onChange={(e) => setSentiment(e.target.value)}
                >
                  <option value="all">All sentiment</option>
                  <option>Bullish</option>
                  <option>Bearish</option>
                  <option>Neutral</option>
                </select>
              </label>
            </div>
            <div className="filter-bar" aria-label="Article categories">
              <Button
                variant="ghost"
                className={category === "all" ? "active" : ""}
                onClick={() => setCategory("all")}
              >
                All signals
              </Button>
              {categories.map((c) => (
                <Button
                  key={c.slug}
                  variant="ghost"
                  className={category === c.slug ? "active" : ""}
                  onClick={() => setCategory(c.slug)}
                >
                  {c.name}
                </Button>
              ))}
            </div>
            <div className="articles-grid">
              {filtered.map((p) => (
                <ArticleCard key={p.id} post={p} />
              ))}
            </div>
            {!filtered.length && (
              <div className="empty-state">
                <p>No stories match these filters.</p>
                <Button
                  variant="link"
                  onClick={() => {
                    setCategory("all");
                    setSentiment("all");
                  }}
                >
                  Reset filters
                </Button>
              </div>
            )}
          </section>
          <aside className="pt-9">
            <Newsletter />
            <ToolLinks />
            <AdSlot />
            <section className="executive">
              <h2 className="flex items-center gap-2">
                <TrendingUp size={17} className="text-primary" /> The signal, distilled.
              </h2>
              <ul>
                {featured.keyTakeaways.map((t, i) => (
                  <li key={t}>
                    <span>0{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ul>
              <Link
                to="/post/$slug"
                params={{ slug: featured.slug }}
                className="text-primary text-xs mt-4 inline-flex gap-2 items-center"
              >
                The full perspective <ArrowRight size={13} />
              </Link>
            </section>
          </aside>
        </div>
        <section className="media-band">
          <div className="section-head mt-0">
            <div>
              <h2 className="section-title">
                <Play /> Beyond the headline
              </h2>
              <p className="section-note mt-2">
                Go deeper into the ideas behind your next decision.
              </p>
            </div>
          </div>
          <div className="media-grid">
            {[
              { post: posts[6], icon: Play, label: "Trading essentials" },
              { post: posts[7], icon: Globe, label: "The crypto briefing" },
              { post: posts[8], icon: ShieldCheck, label: "Everyday money" },
            ].map((m) =>
              m.post ? (
                <Link
                  key={m.label}
                  className="media-card"
                  to="/post/$slug"
                  params={{ slug: m.post.slug }}
                >
                  <m.icon size={25} />
                  <div>
                    <h3>{m.label}</h3>
                    <p>{categoryFor(m.post)?.name} · Read the briefing</p>
                  </div>
                  <ArrowUpRight size={15} className="ml-auto" />
                </Link>
              ) : null,
            )}
          </div>
        </section>
        <section>
          <div className="section-head">
            <h2 className="section-title">Make informed connections.</h2>
            <Link to="/affiliate-disclosure" className="section-note">
              Partner & affiliate disclosure <ArrowUpRight size={11} className="inline" />
            </Link>
          </div>
          <div className="partner-grid">
            {affiliates.map((a) => (
              <div className="partner" key={a.id}>
                <span className="tag text-muted-foreground">{a.type}</span>
                <h3>{a.name}</h3>
                <p>{a.description}</p>
                <a
                  href={a.url}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex items-center gap-2 text-primary text-xs mt-4"
                >
                  Explore the resource <ArrowUpRight size={13} />
                </a>
              </div>
            ))}
          </div>
          <p className="text-muted-foreground text-[9px] mt-4">
            Educational resources, not endorsements. No paid partner placements are active in this
            sample edition.
          </p>
        </section>
      </div>
    </>
  );
}
