import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy, Rss, Send } from "lucide-react";
import { pageHead, pageUrl } from "@/lib/seo";
import { siteConfig } from "@/site.config";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/feed")({
  component: Feed,
  head: () =>
    pageHead(
      "Follow the feed",
      "Get every new HushPip story in your RSS reader or on Telegram.",
      "/feed",
    ),
});

function Feed() {
  const feedUrl = siteConfig.siteUrl ? pageUrl("/rss.xml") : "/rss.xml";
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(new URL(feedUrl, window.location.href).href);
    setCopied(true);
  };
  return (
    <article className="read-layout">
      <span className="tag text-primary">NEVER MISS A STORY</span>
      <h1>Follow the feed.</h1>
      <p className="text-muted-foreground leading-relaxed text-base">
        Every new HushPip story is published to our RSS feed and our Telegram channel the moment it
        goes live.
      </p>
      <div className="executive">
        <Rss className="text-primary mb-4" />
        <h2>Add HushPip to your reader</h2>
        <p className="text-muted-foreground leading-relaxed text-sm mb-5 break-all">{feedUrl}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={copy}>
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy feed link"}
          </Button>
          {siteConfig.siteUrl && (
            <>
              <Button asChild variant="outline">
                <a
                  href={`https://feedly.com/i/subscription/feed/${encodeURIComponent(feedUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Feedly
                </a>
              </Button>
              <Button asChild variant="outline">
                <a
                  href={`https://www.inoreader.com/?add_feed=${encodeURIComponent(feedUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Inoreader
                </a>
              </Button>
            </>
          )}
        </div>
      </div>
      {siteConfig.socials.telegram && (
        <div className="executive">
          <Send className="text-primary mb-4" />
          <h2>Prefer Telegram?</h2>
          <p className="text-muted-foreground leading-relaxed text-sm mb-5">
            The same stories arrive in our channel with a short summary and a link back here.
          </p>
          <Button asChild>
            <a href={siteConfig.socials.telegram} target="_blank" rel="noopener noreferrer">
              <Send /> Join on Telegram
            </a>
          </Button>
        </div>
      )}
      <a href="/rss.xml" className="text-primary text-xs mt-7 inline-flex items-center gap-2">
        <Rss size={13} /> View the raw RSS file
      </a>
    </article>
  );
}
