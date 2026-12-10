import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowRight, Copy, Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPost, postImage, formatDate, authors, posts, categoryFor } from "@/lib/content";
import { pageHead, pageUrl } from "@/lib/seo";
import {
  CategoryTag,
  SentimentBadge,
  StoryMeta,
  ArticleCard,
  AdSlot,
} from "@/components/editorial";
export const Route = createFileRoute("/post/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData: p, params }) => {
    const head = pageHead(
      p?.title ?? "Story unavailable",
      p?.summary ?? "This story is not available.",
      `/post/${params.slug}`,
      p ? postImage(p) : undefined,
    );
    return {
      ...head,
      meta: [
        ...head.meta,
        { property: "og:type", content: "article" },
        ...(!p ? [{ name: "robots", content: "noindex" }] : []),
      ],
      scripts: p
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "NewsArticle",
                headline: p.title,
                description: p.summary,
                datePublished: p.publishDate,
                author: {
                  "@type": "Organization",
                  name: authors.find((a) => a.id === p.author)?.name ?? p.author,
                },
                publisher: { "@type": "Organization", name: "HushPip" },
                mainEntityOfPage: pageUrl(`/post/${p.slug}`),
                image: postImage(p),
              }),
            },
          ]
        : [],
    };
  },
  component: ArticlePage,
});
function ArticlePage() {
  const p = Route.useLoaderData();
  const [progress, setProgress] = useState(0),
    [copied, setCopied] = useState(false),
    [shareUrl, setShareUrl] = useState("");
  useEffect(() => {
    setShareUrl(window.location.href);
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? window.scrollY / max : 1);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [p.slug]);
  const related = posts.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 2);
  const next = posts[(posts.findIndex((x) => x.id === p.id) + 1) % posts.length];
  const author = authors.find((a) => a.id === p.author);
  const social = [
    {
      name: "X",
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(p.title)}`,
    },
    {
      name: "Telegram",
      url: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(p.title)}`,
    },
    {
      name: "WhatsApp",
      url: `https://wa.me/?text=${encodeURIComponent(`${p.title} ${shareUrl}`)}`,
    },
    {
      name: "LinkedIn",
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    },
  ];
  return (
    <article className="read-layout">
      <progress
        className="reading-progress"
        aria-label="Reading progress"
        value={progress}
        max={1}
      />
      <Link
        to="/category/$slug"
        params={{ slug: categoryFor(p)?.slug ?? "crypto" }}
        className="text-muted-foreground text-xs"
      >
        ← {p.category}
      </Link>
      <div className="flex gap-3 items-center mt-7">
        <CategoryTag post={p} />
        <SentimentBadge sentiment={p.sentiment} />
      </div>
      <h1>{p.title}</h1>
      <p className="text-muted-foreground leading-relaxed text-base mb-6">{p.summary}</p>
      <div className="flex justify-between items-center flex-wrap gap-3">
        <StoryMeta post={p} />
        <time className="font-mono text-[10px] text-muted-foreground" dateTime={p.publishDate}>
          {formatDate(p.publishDate)}
        </time>
      </div>
      <img className="read-cover" src={postImage(p)} alt={p.title} />
      <section className="executive">
        <span className="tag text-primary mb-3">THE SIGNAL, DISTILLED</span>
        <h2>Executive Summary</h2>
        <ul>
          {p.keyTakeaways.map((t, i) => (
            <li key={t}>
              <span>0{i + 1}</span>
              {t}
            </li>
          ))}
        </ul>
      </section>
      <div className="prose">
        <ReactMarkdown>{p.content}</ReactMarkdown>
      </div>
      {p.videoEmbedUrl &&
        /^https:\/\/(www\.)?(youtube-nocookie\.com|youtube\.com|player\.vimeo\.com)\//.test(
          p.videoEmbedUrl,
        ) && (
          <section className="mt-8">
            <h2 className="section-title mb-4">Watch the briefing.</h2>
            <iframe
              className="aspect-video w-full rounded-md border border-border"
              src={p.videoEmbedUrl}
              title={`${p.title} — video briefing`}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </section>
        )}
      <AdSlot slot="article" />
      <div className="share-row">
        <span className="text-xs text-muted-foreground mr-2">Share this signal</span>
        {social.map((s) => (
          <Button key={s.name} variant="outline" size="sm" asChild>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.name}
              <ExternalLink size={12} />
            </a>
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          aria-label="Copy article link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
      <section className="flex gap-4 py-8">
        <span className="author-avatar shrink-0">{author?.initials ?? "HP"}</span>
        <div>
          <h3 className="font-medium font-display">{author?.name ?? p.author}</h3>
          <p className="text-xs text-muted-foreground leading-relaxed mt-2">{author?.bio}</p>
        </div>
      </section>
      {related.length > 0 && (
        <section>
          <h2 className="section-title mb-5">Keep the perspective.</h2>
          <div className="articles-grid">
            {related.map((x) => (
              <ArticleCard key={x.id} post={x} />
            ))}
          </div>
        </section>
      )}
      {next && (
        <Link
          className="flex justify-between items-center gap-4 mt-9 border-t border-border pt-7"
          to="/post/$slug"
          params={{ slug: next.slug }}
        >
          <div>
            <span className="tag text-primary">NEXT STORY</span>
            <h3 className="font-display text-xl mt-2">{next.title}</h3>
          </div>
          <ArrowRight size={22} />
        </Link>
      )}
    </article>
  );
}
